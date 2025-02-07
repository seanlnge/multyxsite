import { z } from "zod";
import { eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure,
} from "~/server/api/trpc";

import { games, deployments, workspaces } from "~/server/db/schema";
import { DeploymentConfiguration } from "~/server/aws";

export const deployRouter = createTRPCRouter({
    getDeployment: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .mutation(async ({ ctx, input }) => {
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });
            if(!deployment) return null;

            return {
                ip: deployment.publicIp,
            };
        }),
        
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

            // Ensure game has not previously been deployed
            const isDeployed = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });
            if(isDeployed) return null;

            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.gameId, input.gameId)
            });
            if(!workspace) return null;

            const config: DeploymentConfiguration = {
                buildImage: "node:18-alpine",
                clientFiles: workspace.clientFiles,
                serverFiles: workspace.serverFiles,
                gameId: game.id,
                runCommand: input.runCommand,
                openPort: 8080,
                region: "us-east-2",
            }

            // Store game in S3 bucket
            await ctx.aws.s3.StoreServerFiles(config);

            // Create docker image and push to ecr
            await ctx.aws.codebuild.BuildDockerImage(config);

            /* // Deploy game in EC2 instance
            const instance = {
                publicIp: '0.0.0.0',
                instanceId: ''
            };

            const deployment = await ctx.db.insert(deployments).values({
                gameId: input.gameId,
                publicIp: instance.publicIp,
                instanceId: instance.instanceId,
                createdById: ctx.session.user.id,
                instanceType: "t3.micro",
                running: true,
            }).returning();

            return deployment; */
        }),

    terminate: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game has previously been deployed
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });
            if(!deployment || deployment.createdById !== ctx.session.user.id || !deployment.running) return null;

            // Stop deployment
            //await ctx.aws.ec2.terminate(deployment.instanceId);
            await ctx.db.update(deployments).set({ running: false }).where(eq(deployments.instanceId, deployment.instanceId));
        }),

    start: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game has previously been deployed
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });
            if(!deployment || deployment.createdById !== ctx.session.user.id || deployment.running) return null;

            // Start deployment
            //await ctx.aws.ec2.start(deployment.instanceId);
            await ctx.db.update(deployments).set({ running: true }).where(eq(deployments.instanceId, deployment.instanceId));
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