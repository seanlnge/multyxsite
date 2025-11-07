import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure,
} from "~/server/api/trpc";

import { games, deployments, workspaces, VCPUOptions, creators, notifications } from "~/server/db/schema";
import { aws } from "~/server/aws";
import type { DeploymentConfiguration } from "~/server/aws";
import { GetRunningGameData, UpdateRunningGame } from "~/server/aws/redis";
import { CalculateTokensPerHour } from "~/lib/utils";
import { v4 as uuidv4 } from 'uuid';
import type { Workspace } from "~/server/db/schema";

export const deployRouter = createTRPCRouter({
    getSavedDeployment: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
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
            vCPU: z.enum(VCPUOptions).optional(),
            gbRAM: z.string().optional(),
            terminationMinutes: z.number().optional(),
            maxPlayers: z.number().int().min(0).optional(),
            forceSignIn: z.boolean().optional()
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
                vCPU: input.vCPU ?? previousDeployment?.vCPU ?? "0.125",
                gbRAM: input.gbRAM ?? previousDeployment?.gbRAM ?? "0.125",
                terminationMinutes: input.terminationMinutes ?? previousDeployment?.terminationMinutes ?? 10,
                maxPlayers: input.maxPlayers ?? previousDeployment?.maxPlayers ?? 100,
                forceSignIn: input.forceSignIn ?? previousDeployment?.forceSignIn ?? false,
                version: uuidv4()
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
            if(deployment.game.status == "running" || deployment.game.status == "paused") throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Please terminate current deployment to redeploy"
            });

            const version = uuidv4();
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

            const gbRAMInvalid = (start: number, end: number, find: string) => {
                return !Array(end-start+1).fill(0).map((_, i) => i+start).includes(parseInt(find));
            };

            // Ensure vCPUs and GBs RAM valid parameters for ECS Fargate task
            if((deployment.vCPU == "0.125" && deployment.gbRAM != "0.125" && deployment.gbRAM != "0.25" && deployment.gbRAM != "0.5")
            || (deployment.vCPU == "0.25" && deployment.gbRAM != "0.25" && deployment.gbRAM != "0.5" && deployment.gbRAM != "1")
            || (deployment.vCPU == "0.5" && deployment.gbRAM != "0.5" &&  gbRAMInvalid(1, 4, deployment.gbRAM))
            || (deployment.vCPU == "1" && gbRAMInvalid(1, 8, deployment.gbRAM))
            || (deployment.vCPU == "2" && gbRAMInvalid(2, 16, deployment.gbRAM))) return {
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

            const necessaryTokens = 15 / 60 * CalculateTokensPerHour(deployment.vCPU, deployment.gbRAM);
            
            if(user.deployTokens < necessaryTokens) return {
                error: true,
                message: "You don't have a sufficient amount of deploy tokens to run this game"
            };

            const config: DeploymentConfiguration = {
                gameId: game.id,
                gbRAM: deployment.gbRAM,
                vCPU: deployment.vCPU,
                terminationMinutes: deployment.terminationMinutes,
                maxPlayers: deployment.maxPlayers,
                forceSignIn: deployment.forceSignIn,
                version: version
            };
            
            await UpdateRunningGame(config);
            if(!workspace.nodes || workspace.nodes.length == 0) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not have any nodes"
            });

            const sfnValid = await aws.sfn.StartDeployFlow(config, workspace as Workspace);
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