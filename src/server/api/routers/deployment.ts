import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure,
} from "~/server/api/trpc";

import { games, deployments, workspaces, creators, notifications, gamesToTags, tags } from "~/server/db/schema";
import { aws } from "~/server/aws";
import type { DeploymentConfiguration } from "~/server/aws";
import { GetRunningGameData } from "~/server/aws/redis";

export const deployRouter = createTRPCRouter({
    getSavedDeployment: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId),
            });
            if(!deployment) return null;
            return deployment;
        }),

    getRunningDeployment: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ input }) => {
            const cache = await GetRunningGameData(input.gameId);
            if(!cache) return null;
            
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { arn, ip, ...gameData } = cache;
            return gameData;
        }),

    getLogs: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            const deployment = await ctx.db.query.deployments.findFirst({
                where: and(eq(deployments.createdById, ctx.session.user.id), eq(deployments.gameId, input.gameId)),
                with: { game: true }
            });
            if(!deployment) return [];

            if(deployment.createdById !== ctx.session.user.id) throw new TRPCError({
                code: "FORBIDDEN",
                message: "Cannot view another user's logs"
            });

            const logs = await aws.cloudwatch.getEcsTaskLogStreams(input.gameId);
            return logs;
        }),

    save: protectedProcedure
        .input(z.object({
            gameId: z.number(),
            terminationMinutes: z.number().optional(),
            maxPlayers: z.number().int().min(0).optional(),
            forceSignIn: z.boolean().optional(),
            tags: z.array(z.string()).optional()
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
                code: "FORBIDDEN",
                message: "Cannot deploy another user's game"
            });

            const previousDeployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });

            const change: DeploymentConfiguration = {
                gameId: input.gameId,
                terminationMinutes: input.terminationMinutes ?? previousDeployment?.terminationMinutes ?? 10,
                maxPlayers: input.maxPlayers ?? previousDeployment?.maxPlayers ?? 100,
                forceSignIn: input.forceSignIn ?? previousDeployment?.forceSignIn ?? false,
                version: crypto.randomUUID()
            };

            if(previousDeployment) {
                await ctx.db.update(deployments).set(change).where(
                    eq(deployments.gameId, input.gameId)
                );
            } else {
                await ctx.db.insert(deployments).values({
                    ...change,
                    createdById: ctx.session.user.id
                });
            }

            if (input.tags) {
                // Delete existing tags
                await ctx.db.delete(gamesToTags).where(eq(gamesToTags.gameId, input.gameId));
                
                if (input.tags.length > 0) {
                    // Ensure all tags exist in the tags table
                    for (const tag of input.tags) {
                        await ctx.db.insert(tags).values({ tag }).onConflictDoNothing();
                    }
                    
                    // Add new tags to game
                    await ctx.db.insert(gamesToTags).values(
                        input.tags.map(tag => ({
                            gameId: input.gameId,
                            tag: tag
                        }))
                    );
                }
            }
        }),
        
        
    // Initialize the deployment stage
    deploy: protectedProcedure
        .input(z.object({ gameId: z.number() }))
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
                code: "FORBIDDEN",
                message: "Cannot deploy another user's game"
            });

            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, game.id),
                with: { game: true }
            });
            if (!deployment) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Deployment settings not found. Please save deployment settings first."
            });

            // Ensure previous deployment is gone before redeploying
            if(deployment.game.status == "building") throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Please wait for current deployment to start before redeploying"
            });
            if(deployment.game.status == "stopping") throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Please wait for current deployment to stop before redeploying"
            });

            const version = crypto.randomUUID();
            await ctx.db.update(deployments).set({ version: version }).where(eq(deployments.gameId, input.gameId));

            // Get game code
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.gameId, input.gameId),
                with: { nodes: true }
            });
            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist"
            });

            // Ensure user has enough tokens to deploy
            const user = await ctx.db.query.creators.findFirst({
                where: eq(creators.id, game.createdById)
            });
            if(!user) throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "User does not exist"
            });

            const config: DeploymentConfiguration = {
                gameId: game.id,
                terminationMinutes: deployment.terminationMinutes,
                maxPlayers: deployment.maxPlayers,
                forceSignIn: deployment.forceSignIn,
                version: version
            };
            
            if(!workspace.nodes || workspace.nodes.length == 0) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not have any nodes"
            });

            const sfnValid = await aws.sfn.StartDeployFlow(config, workspace);
            if(!sfnValid) throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Deploy flow did not start correctly"
            });
            
            await ctx.db.update(games).set({
                status: "building"
            }).where(eq(games.id, game.id));
        }),

    terminate: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game has previously been deployed
            const game = await ctx.db.query.games.findFirst({
                where: eq(games.id, input.gameId)
            });
            if(!game) return new TRPCError({
                code: "BAD_REQUEST",
                message: `Deployment for Multyx Game ID ${input.gameId} does not exist`
            });

            // Ensure game is running and owner is terminating
            if(game.createdById !== ctx.session.user.id) {
                return new TRPCError({
                    code: "FORBIDDEN",
                    message: "Cannot undeploy another user's game"
                });
            }
            if(game.status != "running") {
                return new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Deployment is not running"
                });
            }

            await ctx.db.insert(notifications).values({
                userId: game.createdById,
                action: `/game/${game.id}`,
                title: "Deployment Termination Intiated",
                message: `Your deployment termination for ${game.name} has been initiated`
            });

            // Stop deployment
            await aws.sfn.StartUndeployFlow(input.gameId, true);
            await ctx.db.update(games).set({ status: "stopping" }).where(eq(games.id, input.gameId));
        }),
});