import { z } from "zod";
import { desc, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { games, deployments } from "~/server/db/schema";

export const deployRouter = createTRPCRouter({
    deploy: protectedProcedure
        .input(z.object({ gameId: z.number() }))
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

            const instanceType = "t3.micro";
            const s3Bucket = "";
            const s3Key = "";

            // Deploy game and save in database
            const publicIp = await ctx.aws.deploy(instanceType, s3Bucket, s3Key);
            if(!publicIp) return null;

            const deployment = await ctx.db.insert(deployments).values({
                gameId: input.gameId,
                publicIp: publicIp,
                createdById: ctx.session.user.id,
                instanceType: "t3.micro",
                running: true,
                s3Bucket: "",
                s3Key: ""
            }).returning();

            return deployment;
        }),

    undeploy: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game exists and is made by session user
            const game = await ctx.db.query.games.findFirst({
                where: eq(games.id, input.gameId)
            });

            if(!game) return null;
            if(game.createdById !== ctx.session.user.id) return null;

            // Ensure game has previously been deployed
            const deployment = await ctx.db.query.deployments.findFirst({
                where: eq(deployments.gameId, input.gameId)
            });
            if(!deployment || !deployment.running) return null;

            await ctx.db.delete(deployments).where(eq(deployments.gameId, input.gameId));
        })
});