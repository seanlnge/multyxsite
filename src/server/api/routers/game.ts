import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { games } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";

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
                where: eq(games.createdById, input.userId),
                limit: input.quantity
            });

            return usersGames ?? [];
        }),
    
    create: protectedProcedure
        .input(z.object({ name: z.string().max(256) }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;

            const exists = await ctx.db.query.games.findFirst({
                where: and(
                    eq(games.createdById, user.id),
                    eq(games.name, input.name)
                )
            });
            if(exists) return {
                id: null,
                message: "You already have a game with this name"
            };

            const inserted = await ctx.db.insert(games).values({
                name: input.name,
                createdById: user.id
            }).returning({ id: games.id });

            return { id: inserted[0]?.id, message: null };
        })
})