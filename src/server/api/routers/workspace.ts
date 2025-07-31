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
            changes: z.array(z.object({
                id: z.string(),
                timestamp: z.number(),
                type: z.enum(["create", "update", "delete"]),
                entityType: z.enum(["node", "code"]),
                entityId: z.string(),
                clientGeneratedId: z.string().optional(),
                nodeType: z.string().optional(),
                changes: z.any()
            })),
            timestamp: z.number()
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

            const errors: string[] = [];
            const nodeIds: { [clientId: string]: string } = {};
            const codeUploadUrls: { [clientId: string]: { url: string; serverId: string } } = {};

            // Process changes
            for (const change of input.changes) {
                try {
                    if (change.entityType === "node") {
                        await processNodeChange(change, input.workspaceId, nodeIds, ctx);
                    } else if (change.entityType === "code") {
                        await processCodeChange(change, input.workspaceId, codeUploadUrls, ctx);
                    }
                } catch (error) {
                    errors.push(`Failed to process ${change.entityType} change ${change.entityId}: ${error}`);
                }
            }

            return {
                success: errors.length === 0,
                changes: input.changes,
                nodeIds: Object.keys(nodeIds).length > 0 ? nodeIds : undefined,
                codeUploadUrls: Object.keys(codeUploadUrls).length > 0 ? codeUploadUrls : undefined,
                errors: errors.length > 0 ? errors : undefined
            };
        }),

    createNode: protectedProcedure
        .input(z.object({
            gameId: z.number().int().positive(),
            nodeType: z.enum(workspaceNodeTypes.enumValues),
            nodeName: z.string(),
        }))
        .mutation(async ({ ctx, input }) => {
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: and(eq(workspaces.gameId, input.gameId), eq(workspaces.createdById, ctx.session.user.id))
            });
            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist in your games"
            });

            /* return await ctx.db.insert(workspaceNodes).values({
                nodeId: crypto.randomUUID(),
                workspaceId: workspace.gameId,
                nodeType: input.nodeType,
                nodeSettings: {
                    name: input.nodeName
                },
            }).returning(); */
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

// Helper functions for processing changes
async function processNodeChange(
    change: any, 
    workspaceId: number, 
    nodeIds: { [clientId: string]: string }, 
    ctx: any
) {
    if (change.type === "create") {
        // Generate new server-side ID
        const serverNodeId = crypto.randomUUID();
        const clientNodeId = change.clientGeneratedId || change.entityId;
        
        // Store mapping for client to update
        nodeIds[clientNodeId] = serverNodeId;
        
        // Insert new node
        await ctx.db.insert(workspaceNodes).values({
            nodeId: serverNodeId,
            workspaceId,
            nodeType: change.nodeType,
            nodeName: change.changes.nodeName,
            node: change.changes.node,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
        
    } else if (change.type === "update") {
        // Update existing node
        await ctx.db.update(workspaceNodes)
            .set({
                nodeName: change.changes.nodeName,
                node: change.changes.node,
                updatedAt: new Date(),
            })
            .where(eq(workspaceNodes.nodeId, change.entityId));
            
    } else if (change.type === "delete") {
        // Delete node
        await ctx.db.delete(workspaceNodes)
            .where(eq(workspaceNodes.nodeId, change.entityId));
    }
}

async function processCodeChange(
    change: any, 
    workspaceId: number, 
    codeUploadUrls: { [clientId: string]: { url: string; serverId: string } }, 
    ctx: any
) {
    if (change.type === "create") {
        // Generate new server-side ID
        const serverCodeId = crypto.randomUUID();
        const clientCodeId = change.clientGeneratedId || change.entityId;
        
        // Create presigned URL for code upload using the correct path structure
        const uploadUrl = await aws.s3.CreatePresignedCodePut(workspaceId, serverCodeId);
        
        // Store mapping and URL for client
        codeUploadUrls[clientCodeId] = {
            url: uploadUrl,
            serverId: serverCodeId
        };
        
        // Note: The actual code content will be uploaded by the client using the presigned URL
        
    } else if (change.type === "update") {
        // For code updates, we need to handle the code content separately
        // The code content should be uploaded via S3, not stored in the database
        if (change.changes.code) {
            // Create presigned URL for code upload
            const uploadUrl = await aws.s3.CreatePresignedCodePut(workspaceId, change.entityId);
            
            // Store URL for client to upload the code
            codeUploadUrls[change.entityId] = {
                url: uploadUrl,
                serverId: change.entityId
            };
        }
        
    } else if (change.type === "delete") {
        // Delete code file from S3
        await aws.s3.DeleteCodeFiles(workspaceId, [change.entityId]);
    }
}