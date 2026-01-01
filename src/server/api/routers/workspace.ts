import { z } from "zod";
import { and, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
} from "~/server/api/trpc";

import { workspaceNodes, workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { aws } from "~/server/aws";
import { WorkspaceNodeSchema, WorkspaceGroupSchema, type WorkspaceGroup } from "~/server/workspace/nodes";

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

            // Get all template node IDs
            const templateNodeIds = workspace.nodes
                ?.filter(n => n.node && typeof n.node === 'object' && 'nodeType' in n.node && n.node.nodeType === 'template')
                .map(n => n.nodeId) ?? [];

            // Get presigned URLs for all template images
            const templateImageUrls = await aws.s3.CreateTemplateImageGetUrls(input.gameId, templateNodeIds);

            return {
                ...workspace,
                templateImageUrls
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
            groupAdditions: z.array(WorkspaceGroupSchema).optional(),
            groupDeletions: z.array(z.string()).optional(),
            templateImageChanges: z.array(z.string()).optional(),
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

            // Process group updates
            const currentGroups = (workspace.groups as WorkspaceGroup[]) ?? [];
            let updatedGroups = [...currentGroups];

            if (input.groupDeletions) {
                updatedGroups = updatedGroups.filter(g => !input.groupDeletions?.includes(g.id));
            }

            if (input.groupAdditions) {
                for (const group of input.groupAdditions) {
                    const index = updatedGroups.findIndex(g => g.id === group.id);
                    if (index !== -1) {
                        updatedGroups[index] = group;
                    } else {
                        updatedGroups.push(group);
                    }
                }
            }

            // Update workspace codes and groups
            const updatedCodes = Array.from(codesSet);
            await ctx.db.update(workspaces)
                .set({ codes: updatedCodes, groups: updatedGroups })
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

            // Generate PUT URLs for templates being added/updated OR having explicit image changes
            const imageUpdateNodeIds = new Set<string>(input.templateImageChanges ?? []);
            input.additions
                .filter(n => n.nodeType === 'template')
                .forEach(n => imageUpdateNodeIds.add(n.id));

            const templateImageUrls = await aws.s3.CreateTemplateImagePutUrls(input.workspaceId, Array.from(imageUpdateNodeIds));

            return {
                success: errors.length === 0,
                codeUploadUrls: Object.keys(codeUploadUrls).length > 0 ? codeUploadUrls : undefined,
                templateImageUrls,
                errors: errors.length > 0 ? errors : undefined
            };
        }),


});


