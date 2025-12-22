import { z } from "zod";
import { and, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
} from "~/server/api/trpc";

import { workspaceNodes, workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { aws } from "~/server/aws";
import { WorkspaceNodeSchema, WorkspaceGroupSchema } from "~/server/workspace/nodes";

export const workspaceRouter = createTRPCRouter({
    get: protectedProcedure
        .input(z.object({ gameId: z.number().int() }))
        .query(async ({ ctx, input }) => {
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: and(eq(workspaces.gameId, input.gameId), eq(workspaces.createdById, ctx.session.user.id)),
                with: { nodes: true }
            });

            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist in your games"
            });

            // Get all object node IDs
            const objectNodeIds = workspace.nodes
                ?.filter(n => n.node && typeof n.node === 'object' && 'nodeType' in n.node && n.node.nodeType === 'object')
                .map(n => n.nodeId) ?? [];

            // Get presigned URLs for all object images
            const objectImageUrls = await aws.s3.CreateObjectImageGetUrls(input.gameId, objectNodeIds);

            return {
                ...workspace,
                objectImageUrls
            };
        }),

    getPresignedCodes: protectedProcedure
        .input(z.object({ gameId: z.number().int() }))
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
            workspaceId: z.number().int(),
            additions: z.array(WorkspaceNodeSchema),
            deletions: z.array(z.string()),
            codeUpdates: z.array(z.string()).optional(),
            groups: z.array(WorkspaceGroupSchema)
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

            const codeUpdates = input.codeUpdates ?? [];

            // Add all code updates to the codes set
            for (const codeUuid of codeUpdates) {
                codesSet.add(codeUuid);
            }

            // Process additions - check if node exists in DB
            for (const node of input.additions) {
                try {
                    const existingNode = await ctx.db.query.workspaceNodes.findFirst({
                        where: eq(workspaceNodes.nodeId, node.id)
                    });

                    if (existingNode) {
                        // Update existing node
                        await ctx.db.update(workspaceNodes)
                            .set({
                                node: node,
                            })
                            .where(eq(workspaceNodes.nodeId, node.id));
                    } else {
                        // Add new node
                        await ctx.db.insert(workspaceNodes).values({
                            node: node,
                            nodeId: node.id,
                            workspaceId: input.workspaceId,
                            createdAt: new Date(),
                            updatedAt: new Date(),
                        });
                    }
                } catch (error) {
                    errors.push(`Failed to process node addition ${node.id}: ${String(error)}`);
                }
            }

            // Process deletions
            for (const nodeId of input.deletions) {
                try {
                    const existingNode = await ctx.db.query.workspaceNodes.findFirst({
                        where: eq(workspaceNodes.nodeId, nodeId)
                    });

                    if(!existingNode) continue;

                    // Delete node from DB
                    await ctx.db.delete(workspaceNodes).where(eq(workspaceNodes.nodeId, nodeId));
                } catch (error) {
                    errors.push(`Failed to process node deletion ${nodeId}: ${String(error)}`);
                }
            }

            // Update workspace codes array
            const updatedCodes = Array.from(codesSet);
            await ctx.db.update(workspaces)
                .set({ codes: updatedCodes, groups: input.groups })
                .where(eq(workspaces.gameId, input.workspaceId));

            // Create presigned URLs for code updates
            const codeUploadUrls: Record<string, string> = {};
            for (const codeUuid of codeUpdates) {
                try {
                    const presignedUrl = await aws.s3.CreatePresignedCodePut(input.workspaceId, codeUuid);
                    codeUploadUrls[codeUuid] = presignedUrl;
                } catch (error) {
                    errors.push(`Failed to generate presigned URL for ${codeUuid}: ${String(error)}`);
                }
            }

            const deletedCodes = workspace.codes.filter(code => !updatedCodes.includes(code));
            await aws.s3.DeleteCodeFiles(input.workspaceId, deletedCodes);

            // Generate PUT URLs for ALL objects being added or updated
            const objectNodeIds = input.additions
                .filter(n => n.nodeType === 'object')
                .map(n => n.id);

            const objectImageUrls = await aws.s3.CreateObjectImagePutUrls(input.workspaceId, objectNodeIds);

            return {
                success: errors.length === 0,
                codeUploadUrls: Object.keys(codeUploadUrls).length > 0 ? codeUploadUrls : undefined,
                objectImageUrls,
                errors: errors.length > 0 ? errors : undefined
            };
        }),


});


