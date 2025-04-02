import { z } from "zod";
import { and, asc, desc, eq, exists } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { deployments, Game, games } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
export const gameRouter = createTRPCRouter({
    get: publicProcedure
        .input(z.object({
            gameId: z.number().int(),
            deployment: z.boolean().default(true),
            workspace: z.boolean().default(false),
            creator: z.boolean().default(false)
        }))
        .query(async ({ ctx, input }) => {
            const config = {
                where: eq(games.id, input.gameId),
                with: { tags: true } as Record<string, any>
            };
            if(input.deployment) config.with.deployment = true;
            if(input.workspace) config.with.workspace = true;
            if(input.creator) config.with.creator = true;

            return await ctx.db.query.games.findFirst(config) as Game;
        }),
    
    getGames: publicProcedure
        .input(z.object({
            quantity: z.number().min(1).max(48).default(12),
            sortBy: z.enum(["popular", "unpopular", "newest", "oldest"])
        }))
        .query(async ({ ctx, input }) => {
            const order = input.sortBy == "popular" ? desc(games.createdAt)
            : input.sortBy == "unpopular" ? asc(games.createdAt)
            : input.sortBy == "newest" ? desc(games.updatedAt)
            : asc(games.updatedAt);

            return await ctx.db.select().from(games)
                .orderBy(order)
                .limit(input.quantity)
                .where(exists(
                    ctx.db.select().from(deployments).where(and(
                        eq(deployments.gameId, games.id),
                        eq(deployments.status, "running")
                    ))
                ))
                .execute();
        }),

    getAll: publicProcedure
        .input(z.object({
            userId: z.string(),
            quantity: z.number().min(1).max(10).default(5),
            deployment: z.boolean().default(true),
            workspace: z.boolean().default(false)
        }))
        .query(async ({ ctx, input }) => {
            const config = {
                orderBy: [desc(games.createdAt)],
                where: eq(games.createdById, input.userId),
                limit: input.quantity,
                with: { tags: true } as Record<string, any>
            };

            if(input.deployment) config.with.deployment = true;
            if(input.workspace) config.with.workspace = true;

            return await ctx.db.query.games.findMany(config) as Game[];
        }),
    
    create: protectedProcedure
        .input(z.object({ name: z.string().max(256), description: z.string().max(4096).optional() }))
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
                error: "You already have a game with this name"
            };

            const inserted = await ctx.db.insert(games).values({
                name: input.name,
                createdById: user.id,
                description: input.description
            }).returning({ id: games.id });

            return { id: inserted[0]?.id, error: null };
        }),

    update: protectedProcedure
        .input(z.object({ gameId: z.number().int(), name: z.string().max(256), description: z.string().max(4096).optional() }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;  

            const exists = await ctx.db.query.games.findFirst({
                where: and(
                    eq(games.createdById, user.id),
                    eq(games.id, input.gameId)
                )
            });
            if(!exists) throw new TRPCError({
                code: "UNAUTHORIZED",
                message: "You do not have permission to update this game"
            });

            await ctx.db.update(games).set({
                name: input.name,
                description: input.description
            }).where(eq(games.id, input.gameId));

            return { id: input.gameId, error: null };
        }),

    delete: protectedProcedure
        .input(z.object({ gameId: z.number().int() }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;

            const exists = await ctx.db.query.games.findFirst({
                where: and(
                    eq(games.createdById, user.id),
                    eq(games.id, input.gameId)
                )
            });
            if(!exists) throw new TRPCError({
                code: "UNAUTHORIZED",
                message: "You do not have permission to delete this game"
            });

            await ctx.db.delete(games).where(eq(games.id, input.gameId));
        })
});