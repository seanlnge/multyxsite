import { z } from "zod";
import { and, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { workspaceNodeTypes, workspaceNodes, workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { aws } from "~/server/aws";

export const workspaceRouter = createTRPCRouter({
    get: protectedProcedure
        .input(z.object({ gameId: z.number().int().positive() }))
        .query(async ({ ctx, input }) => {
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: and(eq(workspaces.gameId, input.gameId), eq(workspaces.createdById, ctx.session.user.id))
            });

            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist in your games"
            });

            return workspace;
        }),

    /* Multyx IDE */

    getPresignedNodeflow: protectedProcedure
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
            return await aws.s3.PresignNodeflowGets(workspace);
        }),


        /* Traditional IDE */
        createNode: protectedProcedure
            .input(z.object({
                gameId: z.number().int().positive(),
                nodeType: z.enum(workspaceNodeTypes.enumValues),
                nodeName: z.string(),
                nodeX: z.number(),
                nodeY: z.number(),
            }))
            .mutation(async ({ ctx, input }) => {
                const workspace = await ctx.db.query.workspaces.findFirst({
                    where: and(eq(workspaces.gameId, input.gameId), eq(workspaces.createdById, ctx.session.user.id))
                });
                if(!workspace) throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Workspace does not exist in your games"
                });

                return await ctx.db.insert(workspaceNodes).values({
                    nodeId: crypto.randomUUID(),
                    workspaceId: workspace.gameId,
                    nodeType: input.nodeType,
                    nodeSettings: {
                        name: input.nodeName
                    },
                    nodeX: input.nodeX,
                    nodeY: input.nodeY,
                }).returning();
            }),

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
                filename: z.string(),
                status: z.enum(["updated", "created", "deleted"])
            })),
            serverChanges: z.array(z.object({
                filename: z.string(),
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
            await aws.s3.DeleteGameFiles(input.gameId, "client", clientDeletions.map(del => del.filename));

            // Create presigned put URLs for all client file creations / updates
            const clientUpdates = input.clientChanges.filter(c => c.status === "updated" || c.status === "created");
            const clientSaves = await Promise.all(clientUpdates.map(async update => ({
                filename: update.filename,
                url: await aws.s3.CreatePresignedPut(input.gameId, "client", update.filename)
            })));

            // Delete all changed server files
            const serverDeletions = input.serverChanges.filter(c => c.status === "deleted");
            await aws.s3.DeleteGameFiles(input.gameId, "server", serverDeletions.map(del => del.filename));
            
            // Create presigned put URLs for all server file creations / updates
            const serverUpdates = input.serverChanges.filter((c) => c.status === "updated" || c.status === "created");
            const serverSaves = await Promise.all(serverUpdates.map(async update => ({
                filename: update.filename,
                url: await aws.s3.CreatePresignedPut(input.gameId, "server", update.filename)
            })));

            return { clientSaves, serverSaves };
        }),
});