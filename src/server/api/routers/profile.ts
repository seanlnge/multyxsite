import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";
import { and, eq, inArray } from "drizzle-orm";
import { type Creator, creators, deployments, games, workspaces, creatorAccounts, creatorSessions, notifications, workspaceNodes } from "~/server/db/schema";
import { aws } from "~/server/aws";
import { TRPCClientError } from "@trpc/client";

export const profileRouter = createTRPCRouter({
    getByName: publicProcedure
        .input(z.object({
            displayName: z.string(),
            games: z.boolean().default(false),
            deployments: z.boolean().default(false),
        }))
        .query(async ({ ctx, input }) => {
            const config = {
                where: eq(creators.displayName, input.displayName),
                with: {} as Record<string, unknown>
            };
            if(input.games) config.with.games = true;
            if(input.deployments) config.with.games = { with: { deployment: true } };

            return await ctx.db.query.creators.findFirst(config) as Creator;
        }),

    getById: publicProcedure
        .input(z.object({
            userId: z.string(),
            games: z.boolean().default(false),
            deployments: z.boolean().default(false)
        }))
        .query(async ({ ctx, input }) => {
            const config = {
                where: eq(creators.id, input.userId),
                with: {} as Record<string, unknown>
            };
            if(input.games) config.with.games = true;
            if(input.deployments) config.with.games = { with: { deployment: true } };

            return await ctx.db.query.creators.findFirst(config) as Creator;
        }),

    getImagePutUrl: protectedProcedure
        .query(async ({ ctx }) => {
            const putUrl = await aws.s3.GetAvatarPutUrl(ctx.session.user.id);
            return putUrl;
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

            if(nameExists && nameExists.id !== ctx.session.user.id) throw new TRPCClientError("Display name already exists");

            if(!nameExists?.setupComplete) {
                await aws.s3.StoreDefaultAvatar(ctx.session.user.id);
                await ctx.db.insert(notifications).values({
                    userId: ctx.session.user.id,
                    action: "/welcome",
                    title: "Welcome to Multyx!",
                    message: "Thank you for signing up! You've been awarded 400 deploy tokens to get you started."
                });
                await ctx.db.update(creators).set({
                    deployTokens: 400,
                    setupComplete: true
                }).where(eq(creators.id, ctx.session.user.id));
            }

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
            }).where(eq(creators.id, ctx.session.user.id));
        }),

    delete: protectedProcedure.mutation(async ({ ctx }) => {
        const userWorkspaces = await ctx.db.query.workspaces.findMany({
            where: eq(workspaces.createdById, ctx.session.user.id)
        });
        for(const workspace of userWorkspaces) {
            await ctx.db.delete(workspaceNodes).where(eq(workspaceNodes.workspaceId, workspace.gameId));
        }
           
        await ctx.db.delete(deployments).where(eq(deployments.createdById, ctx.session.user.id));
        await ctx.db.delete(workspaces).where(eq(workspaces.createdById, ctx.session.user.id));
        await ctx.db.delete(games).where(eq(games.createdById, ctx.session.user.id));
        await ctx.db.delete(notifications).where(eq(notifications.userId, ctx.session.user.id));
        await ctx.db.delete(creatorSessions).where(eq(creatorSessions.userId, ctx.session.user.id));
        await ctx.db.delete(creatorAccounts).where(eq(creatorAccounts.userId, ctx.session.user.id));
        await ctx.db.delete(creators).where(eq(creators.id, ctx.session.user.id));
    }),

    notifications: protectedProcedure.query(async ({ ctx }) => {
        const userNotifications = await ctx.db.query.notifications.findMany({
            where: eq(notifications.userId, ctx.session.user.id),
            orderBy: (notifications, { desc }) => [desc(notifications.createdAt)],
        });

        // Mark all notifications as received
        const unreceivedIds = userNotifications.filter(n => !n.received).map(n => n.id);
        if (unreceivedIds.length > 0) {
            await ctx.db.update(notifications).set({ received: true }).where(
                and(
                    inArray(notifications.id, unreceivedIds),
                    eq(notifications.userId, ctx.session.user.id)
                )
            );
        }

        return userNotifications;
    }),

    unreceivedNotifications: protectedProcedure.query(async ({ ctx }) => {
        const unreceivedNotifications = await ctx.db.query.notifications.findMany({
            where: and(
                eq(notifications.userId, ctx.session.user.id),
                eq(notifications.received, false)
            ),
            orderBy: (notifications, { desc }) => [desc(notifications.createdAt)],
        });

        return unreceivedNotifications;
    }),

    markAsRead: protectedProcedure.input(z.object({
        notificationIds: z.array(z.string())
    })).mutation(async ({ ctx, input }) => {
        await ctx.db.update(notifications).set({ read: true }).where(
            and(
                inArray(notifications.id, input.notificationIds),
                eq(notifications.userId, ctx.session.user.id)
            )
        );
    }),
});