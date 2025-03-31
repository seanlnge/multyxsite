import { z } from "zod";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure,
} from "~/server/api/trpc";

import { games, deployments, workspaces, VCPUOptions, creators } from "~/server/db/schema";
import { aws, DeploymentConfiguration } from "~/server/aws";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { GetRunningGameData, UpdateRunningGame } from "~/server/aws/redis";
import { Merge } from "~/server/workspace/utils";
import { CalculateTokensPerHour } from "~/lib/utils";

/**
 * Get deployment and parse database updates from the deployment cache
 * @param db DB instance from trpc context or other
 * @param gameId Number representing game ID
 * @returns Deployment database object or null if nonexistent
 */
async function GetDeployment(db: PostgresJsDatabase<typeof import("c:/Users/seanl/Documents/Coding/multyxsite/src/server/db/schema")>, gameId: number) {
    const deployment = await db.query.deployments.findFirst({
        where: eq(deployments.gameId, gameId)
    });
    if(!deployment) return null;

    const cache = (await GetRunningGameData(gameId)) ?? { ip: "", arn: "" };
    const { ip, arn, ...gameData } = cache;

    // Process if deployment is still building
    if(deployment.status == "building") {
        const status = await aws.sfn.CheckDeployFlowStatus(deployment.gameId);

        // Task failed, update db and return error
        if(!status || status == "FAILED" || status == "ABORTED" || status == "TIMED_OUT") {
            await db.update(deployments).set({
                status: "failed",
            }).where(eq(deployments.gameId, deployment.gameId));
            deployment.status = "failed";
        }

        // Task succeeded
        else if(status == "SUCCEEDED") {
            await db.update(deployments).set({
                status: "running",
                deployTime: new Date()
            }).where(eq(deployments.gameId, deployment.gameId));
            deployment.status = "running";
            deployment.deployTime = new Date();
        }
    } else if(!("status" in cache)) {
        // Task stopped
        await db.update(deployments).set({
            status: "stopped",
        }).where(eq(deployments.gameId, deployment.gameId));
        deployment.status = "stopped";
    }

    const imageUrl = await aws.s3.GetPresignedImageGetUrl(deployment.gameId);
    return { ...gameData, ...deployment, imageUrl };
}

export const deployRouter = createTRPCRouter({
    get: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => await GetDeployment(ctx.db, input.gameId)),


    getFromUser: publicProcedure
        .input(z.object({ userId: z.string() }))
        .query(async ({ ctx, input }) =>
            await ctx.db.query.deployments.findMany({
                where: eq(deployments.createdById, input.userId)
            })
        ),

    getPresignedImageUrls: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            const game = await ctx.db.query.games.findFirst({
                where: eq(games.id, input.gameId)
            });

            if(!game) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Game does not exist"
            });

            const getUrl = await aws.s3.GetPresignedImageGetUrl(game.id);
            const putUrl = await aws.s3.GetPresignedImagePutUrl(game.id);
            return { getUrl, putUrl };
        }),

    save: protectedProcedure
        .input(z.object({
            gameId: z.number(),
            technology: z.enum(["javascript", "typescript"]),
            runCommand: z.string(),
            vCPU: z.enum(VCPUOptions),
            gbRAM: z.string(),
            terminationMinutes: z.number(),
            maxPlayers: z.number().int().min(0),
            forceSignIn: z.boolean()
        }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game exists and is made by session user
            const game = await ctx.db.query.games.findFirst({
                where: eq(games.id, input.gameId)
            });

            if(!game) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Game does not exist!"
            });

            if(game.createdById !== ctx.session.user.id) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Cannot deploy another user's game"
            });

            const deployment = await GetDeployment(ctx.db, input.gameId);

            const change: Merge<DeploymentConfiguration & { status: "stopped" }> = {
                gameId: game.id,
                region: "us-east-2",
                status: "stopped",
                vCPU: input.vCPU,
                gbRAM: input.gbRAM,
                terminationMinutes: input.terminationMinutes,
                maxPlayers: input.maxPlayers,
                forceSignIn: input.forceSignIn,
                technology: input.technology,
                runCommand: input.runCommand
            };

            if(deployment) {
                await ctx.db.update(deployments).set(change).where(
                    eq(deployments.gameId, deployment.gameId)
                );
            } else {
                await ctx.db.insert(deployments).values({
                    ...change,
                    createdById: ctx.session.user.id,
                    clientFolderHash: "",
                    serverFolderHash: "",
                });
            }
        }),
        
        
    // Initialize the deployment stage
    deploy: protectedProcedure
        .input(z.object({
            gameId: z.number(),
            technology: z.enum(["javascript", "typescript"]),
            runCommand: z.string(),
            vCPU: z.enum(VCPUOptions),
            gbRAM: z.string(),
            terminationMinutes: z.number(),
            maxPlayers: z.number().int().min(0),
            forceSignIn: z.boolean()
        }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game exists and is made by session user
            const game = await ctx.db.query.games.findFirst({
                where: eq(games.id, input.gameId)
            });

            if(!game) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Game does not exist!"
            });

            if(game.createdById !== ctx.session.user.id) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Cannot deploy another user's game"
            });

            const deployment = await GetDeployment(ctx.db, input.gameId);

            // Ensure previous deployment is gone before redeploying
            if(deployment?.status == "building") throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Please wait for current deployment to start before redeploying"
            });

            // Get game code
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.gameId, input.gameId)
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
                where: eq(creators.id, game.createdById)
            });
            if(!user) throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "User does not exist"
            });

            const necessaryTokens = 15 / 60 * CalculateTokensPerHour(input.vCPU, input.gbRAM);
            
            if(user.deployTokens < necessaryTokens) return {
                error: true,
                message: "You don't have a sufficient amount of deploy tokens to run this game"
            };

            const config: DeploymentConfiguration = {
                gameId: game.id,
                runCommand: input.runCommand,
                technology: input.technology,
                region: "us-east-2",
                gbRAM: input.gbRAM,
                vCPU: input.vCPU,
                terminationMinutes: input.terminationMinutes,
                maxPlayers: input.maxPlayers,
                forceSignIn: input.forceSignIn
            };

            let deploy = deployment?.status != "running";

            // Store game server in S3 bucket if deployment changed
            const serverFolderHash = await aws.s3.StoreServerFiles(config);
            if(!serverFolderHash) return new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Could not store the server files" });
            const buildServer = serverFolderHash !== deployment?.serverFolderHash;
            deploy ||= serverFolderHash !== deployment?.serverFolderHash;

            // Store client files in S3 bucket
            const clientFolderHash = await aws.s3.StoreClientFiles(config, deployment?.clientFolderHash);
            if(!clientFolderHash) return new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Could not store the client files" });
            deploy ||= clientFolderHash !== deployment?.clientFolderHash;
            
            // If deploying, start step functions, if just updating params, update cache
            if(deploy) {
                const sfnValid = await aws.sfn.StartDeployFlow(config, buildServer);
                if(!sfnValid) throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Deploy flow did not start correctly"
                });
            } else {
                await UpdateRunningGame(config);
            }

            if(deployment) {
                await ctx.db.update(deployments).set({
                    region: config.region,
                    status: deploy ? "building" : "running",
                    clientFolderHash,
                    serverFolderHash,
                    technology: config.technology,
                    runCommand: config.runCommand,
                    vCPU: input.vCPU,
                    gbRAM: input.gbRAM,
                    terminationMinutes: input.terminationMinutes,
                    maxPlayers: input.maxPlayers,
                    forceSignIn: input.forceSignIn
                }).where(
                    eq(deployments.gameId, deployment.gameId)
                );
            } else {
                await ctx.db.insert(deployments).values({
                    createdById: ctx.session.user.id,
                    gameId: game.id,
                    region: config.region,
                    status: "building",
                    technology: config.technology,
                    runCommand: config.runCommand,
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
        .input(z.object({ gameId: z.number() }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game has previously been deployed
            const deployment = await GetDeployment(ctx.db, input.gameId);
            if(!deployment) return new TRPCError({
                code: "BAD_REQUEST",
                message: `Deployment for Multyx Game ID ${input.gameId} does not exist`
            });

            // Ensure game is running and owner is terminating
            if(deployment.createdById !== ctx.session.user.id || deployment.status == "stopped") {
                return new TRPCError({
                    code: "BAD_REQUEST",
                    message: deployment.status == "stopped" ? "Deployment is already terminated" : "Cannot undeploy another user's game"
                });
            }

            // Stop deployment
            await aws.sfn.StartUndeployFlow(input.gameId, true);
            await ctx.db.update(deployments).set({
                status: "stopped",
            }).where(eq(deployments.gameId, deployment.gameId));
        }),
});