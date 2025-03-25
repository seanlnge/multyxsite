import { z } from "zod";
import { and, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { games, Workspace, workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { GetClientFiles, GetServerFiles, StoreChanges, type Template } from "~/server/workspace";
import { GetProminentLanguage } from '../../workspace/utils';
import { aws } from "~/server/aws";

export const workspaceRouter = createTRPCRouter({
    getFileStore: protectedProcedure
        .input(z.object({ gameId: z.number().int().positive() }))
        .query(async ({ ctx, input }) => {
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: and(
                    eq(workspaces.gameId, input.gameId),
                    eq(workspaces.createdById, ctx.session.user.id)
                )
            });
            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist in your games"
            });

            return {
                server: await aws.s3.LoadPresignedGets(input.gameId, "server"),
                client: await aws.s3.LoadPresignedGets(input.gameId, "client"),
            };
        }),

    getPresignedSaves: protectedProcedure
        .input(z.object({
            gameId: z.number().int().positive(),
            clientChanges: z.array(z.object({
                path: z.array(z.string()),
                status: z.enum(["updated", "created", "deleted"])
            })),
            serverChanges: z.array(z.object({
                path: z.array(z.string()),
                status: z.enum(["updated", "created", "deleted"])
            })),
        }))
        .query(async ({ ctx, input }) => {
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: and(
                    eq(workspaces.gameId, input.gameId),
                    eq(workspaces.createdById, ctx.session.user.id)
                )
            });
            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist in your games"
            });

            // Delete all changed client files
            const clientDeletions = input.clientChanges.filter(c => c.status === "deleted");
            await aws.s3.DeleteGameFiles(input.gameId, "client", clientDeletions.map(del => del.path));

            // Create presigned put URLs for all client file creations / updates
            const clientUpdates = input.clientChanges.filter(c => c.status === "updated" || c.status === "created");
            const clientSaves = await Promise.all(clientUpdates.map(async update => ({
                path: update.path,
                url: await aws.s3.CreatePresignedPut(input.gameId, "client", update.path)
            })));

            // Delete all changed server files
            const serverDeletions = input.serverChanges.filter(c => c.status === "deleted");
            await aws.s3.DeleteGameFiles(input.gameId, "server", serverDeletions.map(del => del.path));
            
            // Create presigned put URLs for all server file creations / updates
            const serverUpdates = input.serverChanges.filter((c) => c.status === "updated" || c.status === "created");
            const serverSaves = await Promise.all(serverUpdates.map(async update => ({
                path: update.path,
                url: await aws.s3.CreatePresignedPut(input.gameId, "server", update.path)
            })));

            return { clientSaves, serverSaves };
        }),

    getStatistics: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            if(!Number.isInteger(input.gameId)) return null;

            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.gameId, input.gameId)
            });
            if(!workspace) return null;
            
            return GetProminentLanguage(workspace.serverFiles);
        }),

    save: protectedProcedure
        .input(z.object({
            gameId: z.number(),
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
                    eq(workspaces.gameId, input.gameId),
                    eq(workspaces.createdById, user.id)
                )
            });
            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist in your games"
            });

            StoreChanges(input.serverChanges, workspace.serverFiles);
            StoreChanges(input.clientChanges, workspace.clientFiles);

            await ctx.db.update(workspaces).set({
                serverFiles: workspace.serverFiles,
                clientFiles: workspace.clientFiles
            }).where(
                and(
                    eq(workspaces.gameId, input.gameId),
                    eq(workspaces.createdById, user.id)
                )
            );
        }),
    
    create: protectedProcedure
        .input(z.object({
            gameId: z.number(),
            githubRepo: z.object({
                clientRepo: z.string(),
                serverRepo: z.string()
            }).optional(),
            template: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;

            const exists = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.gameId, input.gameId)
            });
            if(exists) throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Workspace already created for game"
            });

            const gameExists = await ctx.db.query.games.findFirst({
                where: and(
                    eq(games.id, input.gameId),
                    eq(games.createdById, user.id)
                )
            });
            if(!gameExists) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "game does not exist in your games"
            });

            if(input.githubRepo) {

            } else {
                const clientFiles = GetClientFiles(input.template as Template);
                const serverFiles = GetServerFiles(input.template as Template);

                const workspace = await ctx.db.insert(workspaces).values({
                    gameId: input.gameId,
                    createdById: user.id,
                    clientFiles: clientFiles,
                    serverFiles: serverFiles
                } as any).returning();

                return { workspace: workspace[0], error: null };         
            }
        })
});