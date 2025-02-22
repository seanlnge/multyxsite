import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";
import { eq } from "drizzle-orm";
import { User, users } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";

export const profileRouter = createTRPCRouter({
    getByName: publicProcedure
        .input(z.object({
            displayName: z.string(),
            games: z.boolean().default(false),
            deployments: z.boolean().default(false),
        }))
        .query(async ({ ctx, input }) => {
            const config = {
                where: eq(users.displayName, input.displayName),
                with: {} as Record<string, any>
            };
            if(input.games) config.with.games = true;
            if(input.deployments) config.with.games = { with: { deployment: true } };

            return await ctx.db.query.users.findFirst(config) as User;
        }),

    getById: publicProcedure
        .input(z.object({
            userId: z.string(),
            games: z.boolean().default(false),
            deployments: z.boolean().default(false)
        }))
        .query(async ({ ctx, input }) => {
            const config = {
                where: eq(users.id, input.userId),
                with: {} as Record<string, any>
            };
            if(input.games) config.with.games = true;
            if(input.deployments) config.with.games = { with: { deployment: true } };

            return await ctx.db.query.users.findFirst(config) as User;
        }),

    setUsername: protectedProcedure
        .input(z.object({ displayName: z.string().max(256) }))
        .mutation(async ({ ctx, input }) => {
            const nameExists = await ctx.db.query.users.findFirst({
                where: eq(users.displayName, input.displayName)
            });
            if(nameExists) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Display name already exists"
            });

            await ctx.db.update(users)
                .set({
                    displayName: input.displayName,
                    setupComplete: true
                })
                .where(eq(users.id, ctx.session.user.id));
        })
});