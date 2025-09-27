import { z } from "zod";
import { and, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
} from "~/server/api/trpc";

import { workspaceNodes, workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { aws } from "~/server/aws";
import { zodNodeSchema } from "~/lib/types";
import { GetAllCodes } from "./nodeflow";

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
            console.log("the input works lmfao retard")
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
                                node: node.node,
                            })
                            .where(eq(workspaceNodes.nodeId, node.nodeId));
                    } else {
                        // Add new node
                        await ctx.db.insert(workspaceNodes).values({
                            workspaceId: node.workspaceId,
                            nodeId: node.nodeId,
                            nodeType: node.nodeType,
                            nodeName: node.nodeName,
                            node: node.node,
                        });
                    }

                    // Add code UUIDs to the set
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument
                    GetAllCodes(node as any).forEach(code => codesSet.add(code));
                } catch (error) {
                    errors.push(`Failed to process node addition ${node.nodeId}: ${String(error)}`);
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

                    // Remove code UUIDs from set
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument
                    GetAllCodes(existingNode as any).forEach(code => codesSet.delete(code));
                } catch (error) {
                    errors.push(`Failed to process node deletion ${nodeId}: ${String(error)}`);
                }
            }

            // Update workspace codes array
            const updatedCodes = Array.from(codesSet);
            await ctx.db.update(workspaces)
                .set({ codes: updatedCodes })
                .where(eq(workspaces.gameId, input.workspaceId));

            // Create presigned URLs for code updates
            const codeUploadUrls: Record<string, string> = {};
            for (const codeUuid of input.codeUpdates) {
                try {
                    const presignedUrl = await aws.s3.CreatePresignedCodePut(input.workspaceId, codeUuid);
                    codeUploadUrls[codeUuid] = presignedUrl;
                } catch (error) {
                    errors.push(`Failed to generate presigned URL for ${codeUuid}: ${String(error)}`);
                }
            }

            const deletedCodes = workspace.codes.filter(code => !updatedCodes.includes(code));
            await aws.s3.DeleteCodeFiles(input.workspaceId, deletedCodes);

            return {
                success: errors.length === 0,
                codeUploadUrls: Object.keys(codeUploadUrls).length > 0 ? codeUploadUrls : undefined,
                errors: errors.length > 0 ? errors : undefined
            };
        }),


});