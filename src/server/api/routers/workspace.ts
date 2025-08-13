import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { workspaceNodeTypes, workspaceNodes, workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { aws } from "~/server/aws";
import { zodNodeSchema, type zodNode } from "~/lib/types";
import crypto from "crypto";

export const workspaceRouter = createTRPCRouter({
    get: protectedProcedure
        .input(z.object({ gameId: z.number().int().positive() }))
        .query(async ({ ctx, input }) => {
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: and(eq(workspaces.gameId, input.gameId), eq(workspaces.createdById, ctx.session.user.id)),
                with: { nodes: true }
            });

            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist in your games"
            });

            return workspace;
        }),

    /* Multyx IDE */

    getPresignedCodes: protectedProcedure
        .input(z.object({ gameId: z.number().int().positive() }))
        .query(async ({ ctx, input }) => {
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: and(eq(workspaces.gameId, input.gameId), eq(workspaces.createdById, ctx.session.user.id))
            });

            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist in your games"
            });
            return await aws.s3.GetPresignedCodes(workspace);
        }),

    saveChanges: protectedProcedure
        .input(z.object({
            workspaceId: z.number().int().positive(),
            additions: z.array(zodNodeSchema),
            deletions: z.array(z.string()),
            codeUpdates: z.array(z.string()),
        }))
        .mutation(async ({ ctx, input }) => {
            // Verify workspace ownership
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: and(eq(workspaces.gameId, input.workspaceId), eq(workspaces.createdById, ctx.session.user.id))
            });

            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist in your games"
            });

            // Get current codes array and convert to set
            const codesSet = new Set(workspace.codes);
            const errors: string[] = [];

            // Process additions - check if node exists in DB
            for (const node of input.additions) {
                if(node.nodeType === "client") continue;

                try {
                    const existingNode = await ctx.db.query.workspaceNodes.findFirst({
                        where: eq(workspaceNodes.nodeId, node.nodeId)
                    });

                    if (existingNode) {
                        // Update existing node
                        await ctx.db.update(workspaceNodes)
                            .set({
                                nodeType: node.nodeType,
                                nodeName: node.nodeName,
                                node: node.node as any,
                            })
                            .where(eq(workspaceNodes.nodeId, node.nodeId));
                    } else {
                        // Add new node
                        await ctx.db.insert(workspaceNodes).values({
                            workspaceId: node.workspaceId,
                            nodeId: node.nodeId,
                            nodeType: node.nodeType,
                            nodeName: node.nodeName,
                            node: node.node as any,
                        });
                    }

                    // Add code UUIDs to the set
                    if (["trigger", "function", "space"].includes(node.nodeType) && "code" in node.node && node.node.code) {
                        codesSet.add(node.node.code.uuid);
                    }
                    if (node.nodeType === "interactive" && "events" in node.node && node.node.events) {
                        Object.values(node.node.events).forEach(eventCodeUuid => {
                            if (typeof eventCodeUuid === "string") {
                                codesSet.add(eventCodeUuid);
                            }
                        });
                    }
                } catch (error) {
                    errors.push(`Failed to process node addition ${node.nodeId}: ${error}`);
                }
            }

            // Process deletions
            for (const nodeId of input.deletions) {
                try {
                    const existingNode = await ctx.db.query.workspaceNodes.findFirst({
                        where: eq(workspaceNodes.nodeId, nodeId)
                    });

                    if (existingNode) {
                        // Delete node from DB
                        await ctx.db.delete(workspaceNodes)
                            .where(eq(workspaceNodes.nodeId, nodeId));
                    } else {
                        // Remove code UUIDs from set and delete S3 files
                        // This would require getting the node data to know which codes to remove
                        // For now, we'll just remove from the set if it exists
                        codesSet.delete(nodeId);
                        
                        // Delete S3 file if it exists
                        try {
                            await aws.s3.DeleteGameFiles(input.workspaceId, "server", [nodeId]);
                        } catch (s3Error) {
                            // Ignore S3 errors for non-existent files
                            console.log(`S3 deletion failed for ${nodeId}:`, s3Error);
                        }
                    }
                } catch (error) {
                    errors.push(`Failed to process node deletion ${nodeId}: ${error}`);
                }
            }

            // Update workspace codes array
            const updatedCodes = Array.from(codesSet);
            await ctx.db.update(workspaces)
                .set({ codes: updatedCodes })
                .where(eq(workspaces.gameId, input.workspaceId));

            // Create presigned URLs for code updates
            const codeUploadUrls: { [codeUuid: string]: string } = {};
            for (const codeUuid of input.codeUpdates) {
                try {
                    const presignedUrl = await aws.s3.CreatePresignedCodePut(input.workspaceId, codeUuid);
                    codeUploadUrls[codeUuid] = presignedUrl;
                } catch (error) {
                    errors.push(`Failed to generate presigned URL for ${codeUuid}: ${error}`);
                }
            }

            return {
                success: errors.length === 0,
                codeUploadUrls: Object.keys(codeUploadUrls).length > 0 ? codeUploadUrls : undefined,
                errors: errors.length > 0 ? errors : undefined
            };
        }),

    /* Traditional IDE */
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