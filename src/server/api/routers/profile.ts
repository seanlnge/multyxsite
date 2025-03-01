import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";
import { eq } from "drizzle-orm";
import { Creator, creators } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";

export const profileRouter = createTRPCRouter({
    getByName: publicProcedure
        .input(z.object({
            displayName: z.string(),
            spaces: z.boolean().default(false),
            deployments: z.boolean().default(false),
        }))
        .query(async ({ ctx, input }) => {
            const config = {
                where: eq(creators.displayName, input.displayName),
                with: {} as Record<string, any>
            };
            if(input.spaces) config.with.spaces = true;
            if(input.deployments) config.with.spaces = { with: { deployment: true } };

            return await ctx.db.query.creators.findFirst(config) as Creator;
        }),

    getById: publicProcedure
        .input(z.object({
            userId: z.string(),
            spaces: z.boolean().default(false),
            deployments: z.boolean().default(false)
        }))
        .query(async ({ ctx, input }) => {
            const config = {
                where: eq(creators.id, input.userId),
                with: {} as Record<string, any>
            };
            if(input.spaces) config.with.spaces = true;
            if(input.deployments) config.with.spaces = { with: { deployment: true } };

            return await ctx.db.query.creators.findFirst(config) as Creator;
        }),

    setUsername: protectedProcedure
        .input(z.object({ displayName: z.string().max(256) }))
        .mutation(async ({ ctx, input }) => {
            const nameExists = await ctx.db.query.creators.findFirst({
                where: eq(creators.displayName, input.displayName)
            });
            if(nameExists) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Display name already exists"
            });

            await ctx.db.update(creators)
                .set({
                    displayName: input.displayName,
                    setupComplete: true
                })
                .where(eq(creators.id, ctx.session.user.id));
        })
});