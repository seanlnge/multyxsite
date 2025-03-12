import { z } from "zod";
import { and, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { spaces, Workspace, workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { GetClientFiles, GetServerFiles, StoreChanges, type Template } from "~/server/workspace";
import { GetProminentLanguage } from '../../workspace/utils';

export const workspaceRouter = createTRPCRouter({
    get: protectedProcedure
        .input(z.object({ spaceId: z.number() }))
        .query(async ({ ctx, input }) => {
            if(!Number.isInteger(input.spaceId)) return null;

            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.spaceId, input.spaceId)
            });

            if(workspace?.createdById !== ctx.session.user.id) return null;
            
            return workspace ?? null;
        }),

    getStatistics: publicProcedure
        .input(z.object({ spaceId: z.number() }))
        .query(async ({ ctx, input }) => {
            if(!Number.isInteger(input.spaceId)) return null;

            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.spaceId, input.spaceId)
            });
            if(!workspace) return null;
            
            return GetProminentLanguage(workspace.serverFiles);
        }),

    save: protectedProcedure
        .input(z.object({
            spaceId: z.number(),
            clientChanges: z.array(z.object({
                path: z.array(z.string()),
                content: z.string().optional(),
                status: z.enum(["updated", "created", "deleted"])
            })),
            serverChanges: z.array(z.object({
                path: z.array(z.string()),
                content: z.string().optional(),
                status: z.enum(["updated", "created", "deleted"])
            })),
        }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;
            
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: and(
                    eq(workspaces.spaceId, input.spaceId),
                    eq(workspaces.createdById, user.id)
                )
            });
            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist in your spaces"
            });

            StoreChanges(input.serverChanges, workspace.serverFiles);
            StoreChanges(input.clientChanges, workspace.clientFiles);

            await ctx.db.update(workspaces).set({
                serverFiles: workspace.serverFiles,
                clientFiles: workspace.clientFiles
            }).where(
                and(
                    eq(workspaces.spaceId, input.spaceId),
                    eq(workspaces.createdById, user.id)
                )
            );
        }),
    
    create: protectedProcedure
        .input(z.object({
            spaceId: z.number(),
            githubRepo: z.object({
                clientRepo: z.string(),
                serverRepo: z.string()
            }).optional(),
            template: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;

            const exists = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.spaceId, input.spaceId)
            });
            if(exists) throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Workspace already created for space"
            });

            const spaceExists = await ctx.db.query.spaces.findFirst({
                where: and(
                    eq(spaces.id, input.spaceId),
                    eq(spaces.createdById, user.id)
                )
            });
            if(!spaceExists) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "space does not exist in your spaces"
            });

            if(input.githubRepo) {

            } else {
                const clientFiles = GetClientFiles(input.template as Template);
                const serverFiles = GetServerFiles(input.template as Template);

                const workspace = await ctx.db.insert(workspaces).values({
                    spaceId: input.spaceId,
                    createdById: user.id,
                    clientFiles: clientFiles,
                    serverFiles: serverFiles
                } as any).returning();

                return { workspace: workspace[0], error: null };         
            }
        })
});