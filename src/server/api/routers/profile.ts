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

    updateProfile: protectedProcedure
        .input(z.object({
            displayName: z.string().max(256),
            description: z.string().max(4096),
            github: z.string().max(256).optional(),
            linkedin: z.string().max(256).optional(),
            instagram: z.string().max(256).optional(),
            twitter: z.string().max(256).optional(),
            website: z.string().max(1024).optional()
        })).mutation(async ({ ctx, input }) => {
            const nameExists = await ctx.db.query.creators.findFirst({
                where: eq(creators.displayName, input.displayName)
            });

            if(nameExists && nameExists.id !== ctx.session.user.id) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Display name already exists"
            });

            const links: Omit<typeof input, "displayName" | "description"> = {};
            if(input.github) links.github = input.github;
            if(input.linkedin) links.linkedin = input.linkedin;
            if(input.instagram) links.instagram = input.instagram;
            if(input.twitter) links.twitter = input.twitter;
            if(input.website) links.website = input.website;

            await ctx.db.update(creators).set({
                displayName: input.displayName,
                description: input.description,
                ...links,
                setupComplete: true
            }).where(eq(creators.id, ctx.session.user.id));
        }),
});