import { z } from "zod";
import { and, asc, desc, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { Space, spaces } from "~/server/db/schema";

export const spaceRouter = createTRPCRouter({
    get: publicProcedure
        .input(z.object({
            spaceId: z.number().int(),
            deployment: z.boolean().default(true),
            workspace: z.boolean().default(false),
            creator: z.boolean().default(false)
        }))
        .query(async ({ ctx, input }) => {
            const config = {
                where: eq(spaces.id, input.spaceId),
                with: {} as Record<string, any>
            };
            if(input.deployment) config.with.deployment = true;
            if(input.workspace) config.with.workspace = true;
            if(input.creator) config.with.creator = true;

            return await ctx.db.query.spaces.findFirst(config) as Space;
        }),
    
    getSpaces: publicProcedure
        .input(z.object({
            quantity: z.number().min(1).max(48).default(12),
            sortBy: z.enum(["popular", "unpopular", "newest", "oldest"])
        }))
        .query(async ({ ctx, input }) => {
            const order = input.sortBy == "popular" ? desc(spaces.createdAt)
            : input.sortBy == "unpopular" ? asc(spaces.createdAt)
            : input.sortBy == "newest" ? desc(spaces.updatedAt)
            : asc(spaces.updatedAt);

            
            return await ctx.db.query.spaces.findMany({
                orderBy: [order],
                limit: input.quantity
            }) as Space[];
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
                orderBy: [desc(spaces.createdAt)],
                where: eq(spaces.createdById, input.userId),
                limit: input.quantity,
                with: {} as Record<string, any>
            };

            if(input.deployment) config.with.deployment = true;
            if(input.workspace) config.with.workspace = true;

            return await ctx.db.query.spaces.findMany(config) as Space[];
        }),
    
    create: protectedProcedure
        .input(z.object({ name: z.string().max(256), description: z.string().max(4096).optional() }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;

            const exists = await ctx.db.query.spaces.findFirst({
                where: and(
                    eq(spaces.createdById, user.id),
                    eq(spaces.name, input.name)
                )
            });
            if(exists) return {
                id: null,
                error: "You already have a space with this name"
            };

            const inserted = await ctx.db.insert(spaces).values({
                name: input.name,
                createdById: user.id,
                description: input.description
            }).returning({ id: spaces.id });

            return { id: inserted[0]?.id, error: null };
        })
})