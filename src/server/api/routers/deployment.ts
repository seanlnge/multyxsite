import { z } from "zod";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure,
} from "~/server/api/trpc";

import { spaces, deployments, workspaces, VCPUOptions, creators } from "~/server/db/schema";
import { aws, DeploymentConfiguration } from "~/server/aws";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { GetRunningSpaceData, UpdateRunningSpace } from "~/server/aws/redis";
import { HashFolderStructure } from "~/server/workspace/utils";
import { CalculateTokensPerHour } from "~/lib/utils";
import { TRPCClientError } from "@trpc/client";

/**
 * Get deployment and parse database updates from the deployment cache
 * @param db DB instance from trpc context or other
 * @param spaceId Number representing space ID
 * @returns Deployment database object or null if nonexistent
 */
async function GetDeployment(db: PostgresJsDatabase<typeof import("c:/Users/seanl/Documents/Coding/multyxsite/src/server/db/schema")>, spaceId: number) {
    const deployment = await db.query.deployments.findFirst({
        where: eq(deployments.spaceId, spaceId)
    });
    if(!deployment) return null;

    const cache = (await GetRunningSpaceData(spaceId)) ?? { ip: "", arn: "" };
    const { ip, arn, ...spaceData } = cache;

    // Process if deployment is still building
    if(deployment.status == "building") {
        const status = await aws.sfn.CheckDeployFlowStatus(deployment.spaceId);

        // Task failed, update db and return error
        if(!status || status == "FAILED" || status == "ABORTED" || status == "TIMED_OUT") {
            await db.update(deployments).set({
                status: "failed",
            }).where(eq(deployments.spaceId, deployment.spaceId));
            deployment.status = "failed";
        }

        // Task succeeded
        else if(status == "SUCCEEDED") {
            await db.update(deployments).set({
                status: "running",
                deployTime: new Date()
            }).where(eq(deployments.spaceId, deployment.spaceId));
            deployment.status = "running";
            deployment.deployTime = new Date();
        }
    } else if(!("status" in cache)) {
        // Task stopped
        await db.update(deployments).set({
            status: "stopped",
        }).where(eq(deployments.spaceId, deployment.spaceId));
        deployment.status = "stopped";
    }

    return { ...spaceData, ...deployment };
}

export const deployRouter = createTRPCRouter({
    get: publicProcedure
        .input(z.object({ spaceId: z.number() }))
        .query(async ({ ctx, input }) => await GetDeployment(ctx.db, input.spaceId)),


    getFromUser: publicProcedure
        .input(z.object({ userId: z.string() }))
        .query(async ({ ctx, input }) =>
            await ctx.db.query.deployments.findMany({
                where: eq(deployments.createdById, input.userId)
            })
        ),
        
    // Initialize the deployment stage
    deploy: protectedProcedure
        .input(z.object({
            spaceId: z.number(),
            technology: z.enum(["javascript", "typescript"]),
            runCommand: z.string(),
            vCPU: z.enum(VCPUOptions),
            gbRAM: z.string(),
            terminationMinutes: z.number(),
            maxPlayers: z.number().int().min(0),
            forceSignIn: z.boolean()
        }))
        .mutation(async ({ ctx, input }) => {
            // Ensure space exists and is made by session user
            const space = await ctx.db.query.spaces.findFirst({
                where: eq(spaces.id, input.spaceId)
            });

            if(!space) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Space does not exist!"
            });

            if(space.createdById !== ctx.session.user.id) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Cannot deploy another user's space"
            });

            const deployment = await GetDeployment(ctx.db, input.spaceId);

            // Ensure previous deployment is gone before redeploying
            if(deployment?.status == "building") throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Please wait for current deployment to start before redeploying"
            });

            // Get space code
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.spaceId, input.spaceId)
            });
            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist"
            });

            const gbRAMInvalid = (start: number, end: number, find: string) => {
                return !Array(end-start+1).fill(0).map((_, i) => i+start).includes(parseInt(find));
            };

            // Ensure vCPUs and GBs RAM valid parameters for ECS Fargate task
            if((input.vCPU == "0.125" && input.gbRAM != "0.125" && input.gbRAM != "0.25" && input.gbRAM != "0.5")
            || (input.vCPU == "0.25" && input.gbRAM != "0.25" && input.gbRAM != "0.5" && input.gbRAM != "1")
            || (input.vCPU == "0.5" && input.gbRAM != "0.5" &&  gbRAMInvalid(1, 4, input.gbRAM))
            || (input.vCPU == "1" && gbRAMInvalid(1, 8, input.gbRAM))
            || (input.vCPU == "2" && gbRAMInvalid(2, 16, input.gbRAM))) return {
                error: true,
                message: "Invalid machine options for vCPUs and GBs RAM"
            };

            // Ensure user has enough tokens to deploy
            const user = await ctx.db.query.creators.findFirst({
                where: eq(creators.id, space.createdById)
            });
            if(!user) throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "User does not exist"
            });

            const necessaryTokens = 15 / 60 * CalculateTokensPerHour(input.vCPU, input.gbRAM);
            
            if(user.deployTokens < necessaryTokens) return {
                error: true,
                message: "You don't have a sufficient amount of deploy tokens to run this space"
            };

            const config: DeploymentConfiguration = {
                clientFiles: workspace.clientFiles,
                serverFiles: workspace.serverFiles,
                spaceId: space.id,
                runCommand: input.runCommand,
                technology: input.technology,
                region: "us-east-2",
                gbRAM: input.gbRAM,
                vCPU: input.vCPU,
                terminationMinutes: input.terminationMinutes,
                maxPlayers: input.maxPlayers,
                forceSignIn: input.forceSignIn
            };

            // Push dockerfile and buildspec to s3 so codebuild can create image to push to ecr
            config.serverFiles.children.push(
                { name: "buildspec.yml", content: aws.build.GenerateBuildspec(config) },
                { name: "Dockerfile", content: aws.build.GenerateDockerImage(config) }
            );

            let buildServer = false;
            let deploy = deployment?.status != "running";

            // Store space server in S3 bucket if deployment changed
            const serverFolderHash = HashFolderStructure(config.serverFiles);
            if(serverFolderHash != deployment?.serverFolderHash) {
                buildServer = true;
                deploy = true;
                if(deployment) await aws.s3.DeleteServerFiles(input.spaceId);
                await aws.s3.StoreServerFiles(config);
            }

            // Store client files in S3 bucket
            const clientFolderHash = HashFolderStructure(config.clientFiles);
            if(clientFolderHash != deployment?.clientFolderHash) {
                deploy = true;
                if(deployment) await aws.s3.DeleteClientFiles(input.spaceId, clientFolderHash);
                await aws.s3.StoreClientFiles(config, clientFolderHash);
            }
            
            // If deploying, start step functions, if just updating params, update cache
            if(deploy) {
                const sfnValid = await aws.sfn.StartDeployFlow(config, buildServer);
                if(!sfnValid) throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Deploy flow did not start correctly"
                });
            } else {
                await UpdateRunningSpace(config);
            }

            if(deployment) {
                await ctx.db.update(deployments).set({
                    region: config.region,
                    status: deploy ? "building" : "running",
                    clientFolderHash,
                    serverFolderHash,
                    vCPU: input.vCPU,
                    gbRAM: input.gbRAM,
                    terminationMinutes: input.terminationMinutes,
                    maxPlayers: input.maxPlayers,
                    forceSignIn: input.forceSignIn
                }).where(
                    eq(deployments.spaceId, deployment.spaceId)
                );
            } else {
                await ctx.db.insert(deployments).values({
                    createdById: ctx.session.user.id,
                    spaceId: space.id,
                    region: config.region,
                    status: "building",
                    clientFolderHash,
                    serverFolderHash,
                    vCPU: input.vCPU,
                    gbRAM: input.gbRAM,
                    terminationMinutes: input.terminationMinutes,
                    maxPlayers: input.maxPlayers,
                    forceSignIn: input.forceSignIn
                });
            }
        }),

    terminate: protectedProcedure
        .input(z.object({ spaceId: z.number() }))
        .mutation(async ({ ctx, input }) => {
            // Ensure space has previously been deployed
            const deployment = await GetDeployment(ctx.db, input.spaceId);
            if(!deployment) return new TRPCError({
                code: "BAD_REQUEST",
                message: `Deployment for Multyx Space ID ${input.spaceId} does not exist`
            });

            // Ensure space is running and owner is terminating
            if(deployment.createdById !== ctx.session.user.id || deployment.status == "stopped") {
                return new TRPCError({
                    code: "BAD_REQUEST",
                    message: deployment.status == "stopped" ? "Deployment is already terminated" : "Cannot undeploy another user's space"
                });
            }

            // Stop deployment
            await aws.sfn.StartUndeployFlow(input.spaceId, true);
            await ctx.db.update(deployments).set({
                status: "stopped",
            }).where(eq(deployments.spaceId, deployment.spaceId));
        }),
});