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
import { db } from "~/server/db";

export const deployRouter = createTRPCRouter({
    get: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });
            if(!deployment) return null;

            return {
                status: deployment.status,
                players: deployment.players,
                ip: deployment.ipAddress,
            };
        }),
    
    // Check state of deployment and move to next step if current step completes
    check: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });
            if(!deployment) return null;

            if(deployment.status == "building") {
                const status = await aws.codebuild.CheckBuildStatus(deployment.buildId);

                if(status == "SUCCEEDED") {
                    const taskArn = await aws.ecs.DeployECSTask(deployment.gameId, deployment.region);
                    if(!taskArn) {
                        throw new TRPCError({
                            code: "INTERNAL_SERVER_ERROR",
                            message: "Could not deploy your game. No deployment ARN"
                        });
                    }

                    await db.update(deployments).set({
                        status: "deploying",
                        deploymentArn: taskArn
                    }).where(eq(deployments.gameId, deployment.gameId));

                    return {
                        status: "deploying",
                        players: 0,
                        ip: undefined
                    };
                }

                return {
                    status: "building",
                    players: 0,
                    ip: undefined
                }
            } else if(deployment.status == "deploying") {
                if(!deployment.deploymentArn) throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Could not deploy your game. No deployment ARN"
                });

                const deployStatus = await aws.ecs.CheckDeployStatus(deployment.deploymentArn);
                
                if(deployStatus.status == "succeeded") {
                    if(!deployStatus.ip) throw new TRPCError({
                        code: "INTERNAL_SERVER_ERROR",
                        message: "Could not resolve public IP address"
                    });
                    await aws.redis.CacheRunningIp(deployment.gameId, deployStatus.ip);

                    await db.update(deployments).set({
                        status: "running",
                        ipAddress: deployStatus.ip,
                        deployTime: new Date(),
                    }).where(
                        eq(deployments.gameId, deployment.gameId)
                    );

                    return {
                        status: "running",
                        players: 0,
                        ip: deployStatus.ip
                    };
                } else if(deployStatus.status == "failed") {
                    await db.update(deployments).set({
                        status: "stopped",
                    }).where(
                        eq(deployments.gameId, deployment.gameId)
                    );

                    return { status: "failed" };
                }
            }

            return {
                status: deployment.status,
                players: deployment.players,
                ip: deployment.ipAddress,
            };
        }),
        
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

            if(deployment && Date.now() - deployment?.createdAt.getTime() < 10000) {
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: "Please wait at least 10 seconds to redeploy your game"
                });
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

            // Store game in S3 bucket
            await ctx.aws.s3.StoreServerFiles(config);

            // Create docker image and push to ecr
            const id = (await ctx.aws.codebuild.BuildDockerImage(config)).build?.id;
            if(!id) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Could not build your project"
                });
            }

            if(deployment) {
                await ctx.db.update(deployments).set({
                    buildId: id,
                    region: config.region,
                    status: "building"
                }).where(
                    eq(deployments.gameId, deployment.gameId)
                );
            } else {
                await ctx.db.insert(deployments).values({
                    createdById: ctx.session.user.id,
                    buildId: id,
                    gameId: game.id,
                    region: config.region,
                    status: "building",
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
            //await ctx.aws.ec2.start(deployment.instanceId);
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
            //if(deployment.running) await ctx.aws.ec2.undeploy(deployment.instanceId);

            await ctx.db.delete(deployments).where(eq(deployments.gameId, input.gameId));
        })
});