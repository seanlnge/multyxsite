import { z } from "zod";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure,
} from "~/server/api/trpc";

import { games, deployments, workspaces } from "~/server/db/schema";
import { aws, DeploymentConfiguration } from "~/server/aws";
import { CheckDeployFlowStatus } from "~/server/aws/sfn";

export const deployRouter = createTRPCRouter({
    check: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });
            if(!deployment) return null;

            // Process if deployment is still building
            if(deployment.status == "building") {
                const status = await CheckDeployFlowStatus(deployment.gameId);

                // Task failed, update db and return error
                if(!status || status == "FAILED") {
                    await ctx.db.update(deployments).set({
                        status: "stopped",
                    }).where(eq(deployments.gameId, deployment.gameId));

                    throw new TRPCError({
                        code: "INTERNAL_SERVER_ERROR",
                        message: "Deployment flow failed to finish properly"
                    });
                }

                // Task succeeded
                if(status == "RUNNING") {
                    await ctx.db.update(deployments).set({
                        status: "running",
                        deployTime: new Date(),
                        players: 0
                    }).where(eq(deployments.gameId, deployment.gameId));
                }
            }

            return {
                status: deployment.status,
                players: deployment.players,
            };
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
            gameId: z.number(),
            technology: z.enum(["javascript", "typescript"]),
            runCommand: z.string()
        }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game exists and is made by session user
            const game = await ctx.db.query.games.findFirst({
                where: eq(games.id, input.gameId)
            });

            if(!game) return null;
            if(game.createdById !== ctx.session.user.id) return null;

            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });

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
                        message: "Please wait at least 10 seconds to redeploy your game"
                    });
                }

                // stop current deployment
            }

            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.gameId, input.gameId)
            });
            if(!workspace) return null;

            const config: DeploymentConfiguration = {
                clientFiles: workspace.clientFiles,
                serverFiles: workspace.serverFiles,
                gameId: game.id,
                runCommand: input.runCommand,
                technology: input.technology,
                region: "us-east-2",
            }

            // Store game server in S3 bucket
            await aws.s3.StoreServerFiles(config);

            // Start StepFunctions flow to deploy
            const sfnValid = await aws.sfn.StartDeployFlow(config);
            if(!sfnValid) throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Deploy flow did not start correctly"
            });

            // Store client files in S3 bucket
            const nonce = await aws.s3.StoreClientFiles(config);
            if(deployment) {
                await ctx.db.update(deployments).set({
                    region: config.region,
                    status: "building",
                    clientFileNonce: nonce
                }).where(
                    eq(deployments.gameId, deployment.gameId)
                );
            } else {
                await ctx.db.insert(deployments).values({
                    createdById: ctx.session.user.id,
                    gameId: game.id,
                    region: config.region,
                    status: "building",
                    clientFileNonce: nonce
                });
            }

            return { status: "building" };
        }),

    terminate: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game has previously been deployed
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });
            if(!deployment || deployment.createdById !== ctx.session.user.id || deployment.status == "stopped") return null;

            // Stop deployment
            //await ctx.aws.ec2.terminate(deployment.instanceId);
            await ctx.db.update(deployments).set({ status: "stopped" }).where(eq(deployments.gameId, deployment.gameId));
        }),

    start: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game has previously been deployed
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });
            if(!deployment || deployment.createdById !== ctx.session.user.id || deployment.status == "running") return null;

            // Start deployment
            await ctx.db.update(deployments).set({ status: "running" }).where(eq(deployments.gameId, deployment.gameId));
        }),

    undeploy: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game has previously been deployed
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });
            if(!deployment || deployment.createdById !== ctx.session.user.id) return null;

            // Stop deployment and delete in database
            await ctx.db.delete(deployments).where(eq(deployments.gameId, input.gameId));
        })
});