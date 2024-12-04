import { z } from "zod";
import { desc, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { games, users } from "~/server/db/schema";

export const gameRouter = createTRPCRouter({
    get: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            if(!Number.isInteger(input.gameId)) return null;

            const game = await ctx.db.query.games.findFirst({
                where: eq(games.id, input.gameId)
            });
            return game ?? null;
        }),

    getLatest: publicProcedure
        .input(z.object({ quantity: z.number().min(1).max(50).default(10) }))
        .query(async ({ ctx, input }) => {
            const newGames = await ctx.db.query.games.findMany({
                orderBy: [desc(games.createdAt)],
                limit: input.quantity
            });

            return newGames ?? [];
        }),

    getFromUser: publicProcedure
        .input(z.object({ userId: z.string(), quantity: z.number().min(1).max(10).default(5) }))
        .query(async ({ ctx, input }) => {
            const usersGames = await ctx.db.query.games.findMany({
                orderBy: [desc(games.createdAt)],
                where: eq(users.id, input.userId),
                limit: input.quantity
            });

            return usersGames ?? [];
        }),
    
    create: protectedProcedure
        .input(z.object({ name: z.string().max(256) }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;

            await ctx.db.insert(games).values({
                name: input.name,
                createdById: user.id,
            });
        })
})