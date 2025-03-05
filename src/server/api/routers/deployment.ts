import { z } from "zod";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure,
} from "~/server/api/trpc";

import { spaces, deployments, workspaces, VCPUOptions } from "~/server/db/schema";
import { aws, DeploymentConfiguration } from "~/server/aws";
import { CheckDeployFlowStatus, StartUndeployFlow } from "~/server/aws/sfn";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { GetRunningSpaceData } from "~/server/aws/redis";

/**
 * Get deployment and parse database updates if still building
 * @param db DB instance from trpc context or other
 * @param spaceId Number representing space ID
 * @returns Deployment database object or null if nonexistent
 */
async function GetDeployment(db: PostgresJsDatabase<typeof import("c:/Users/seanl/Documents/Coding/multyxsite/src/server/db/schema")>, spaceId: number) {
    const deployment = await db.query.deployments.findFirst({
        where: eq(deployments.spaceId, spaceId)
    });
    if(!deployment) return null;

    // Process if deployment is still building
    if(deployment.status == "building") {
        const status = await CheckDeployFlowStatus(deployment.spaceId);

        // Task failed, update db and return error
        if(!status || status == "FAILED" || status == "ABORTED" || status == "TIMED_OUT") {
            await db.update(deployments).set({
                status: "failed",
            }).where(eq(deployments.spaceId, deployment.spaceId));

            await StartUndeployFlow(deployment.spaceId, true);
        }

        // Task succeeded
        else if(status == "SUCCEEDED") {
            await db.update(deployments).set({
                status: "running",
                deployTime: new Date()
            }).where(eq(deployments.spaceId, deployment.spaceId));
        }
    }

    return deployment;
}

export const deployRouter = createTRPCRouter({
    get: publicProcedure
        .input(z.object({ spaceId: z.number() }))
        .query(async ({ ctx, input }) => {
            return await GetDeployment(ctx.db, input.spaceId);
        }),

    getCache: publicProcedure
        .input(z.object({ spaceId: z.number() }))
        .query(async ({ input }) => {
            const spaceData = await GetRunningSpaceData(input.spaceId);
            if(!spaceData) return undefined;
            
            const { ip, arn, ...toReturn } = spaceData;
            return toReturn; 
        }),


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

            if(!space) return null;
            if(space.createdById !== ctx.session.user.id) return null;

            const deployment = await GetDeployment(ctx.db, input.spaceId);

            // Ensure previous deployment is gone before redeploying
            if(deployment) {
                if(deployment.status == "building") {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: "Please wait for current deployment to start before redeploying"
                    });
                } else if(deployment && Date.now() - deployment?.createdAt.getTime() < 10000) {
                    throw new TRPCError({
                        code: "TOO_MANY_REQUESTS",
                        message: "Please wait at least 10 seconds to redeploy your space"
                    });
                }

                // Stop current deployment and delete previous files
                await aws.sfn.StartUndeployFlow(input.spaceId, true);
                await aws.s3.DeleteServerFiles(input.spaceId);
                await aws.s3.DeleteClientFiles(input.spaceId, deployment.clientFileNonce);
            }

            // Get space code
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.spaceId, input.spaceId)
            });
            if(!workspace) return null;

            const gbRAMInvalid = (start: number, end: number, find: string) => {
                return !Array(end-start+1).fill(0).map((_, i) => i+start).includes(parseInt(find));
            };

            // Ensure vCPUs and GBs RAM valid parameters for ECS Fargate task
            if((input.vCPU == "0.125" && input.gbRAM != "0.125" && input.gbRAM != "0.25" && input.gbRAM != "0.5")
            || (input.vCPU == "0.25" && input.gbRAM != "0.25" && input.gbRAM != "0.5" && input.gbRAM != "1")
            || (input.vCPU == "0.5" && input.gbRAM != "0.5" &&  gbRAMInvalid(1, 4, input.gbRAM))
            || (input.vCPU == "1" && gbRAMInvalid(1, 8, input.gbRAM))
            || (input.vCPU == "2" && gbRAMInvalid(2, 16, input.gbRAM))) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Invalid machine options for vCPUs and GBs RAM"
                });
            }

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

            // Store space server in S3 bucket
            await aws.s3.StoreServerFiles(config);

            // Store client files in S3 bucket
            const nonce = await aws.s3.StoreClientFiles(config);
            
            // Start StepFunctions flow to deploy
            const sfnValid = await aws.sfn.StartDeployFlow(config);
            if(!sfnValid) throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Deploy flow did not start correctly"
            });

            if(deployment) {
                await ctx.db.update(deployments).set({
                    region: config.region,
                    status: "building",
                    clientFileNonce: nonce
                }).where(
                    eq(deployments.spaceId, deployment.spaceId)
                );
            } else {
                await ctx.db.insert(deployments).values({
                    createdById: ctx.session.user.id,
                    spaceId: space.id,
                    region: config.region,
                    status: "building",
                    clientFileNonce: nonce,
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
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.spaceId, input.spaceId)
            });

            // Ensure space is running and owner is terminating
            if(!deployment || deployment.createdById !== ctx.session.user.id || deployment.status == "stopped") {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Cannot terminate deployment"
                });
            };

            // Stop deployment
            await aws.sfn.StartUndeployFlow(input.spaceId, true);
            await aws.s3.DeleteServerFiles(input.spaceId);
            await aws.s3.DeleteClientFiles(input.spaceId, deployment.clientFileNonce);
            await ctx.db.update(deployments).set({
                status: "stopped",
            }).where(eq(deployments.spaceId, deployment.spaceId));
        }),

    pause: protectedProcedure
        .input(z.object({ spaceId: z.number() }))
        .mutation(async ({ ctx, input }) => {
            // Ensure space has previously been deployed
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.spaceId, input.spaceId)
            });

            if(!deployment || deployment.createdById !== ctx.session.user.id || deployment.status == "stopped") return null;

            // Stop deployment
            await aws.sfn.StartUndeployFlow(input.spaceId, false);
            await ctx.db.update(deployments).set({ status: "stopped" }).where(eq(deployments.spaceId, deployment.spaceId));
            return { success: true };
        })
});