import { z } from "zod";
import { and, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure,
} from "~/server/api/trpc";

import { workspaceNodes, workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { aws } from "~/server/aws";
import { WorkspaceNodeSchema, WorkspaceGroupSchema } from "~/server/workspace/nodes";
import { GenerateTemplate } from "~/server/workspace/templates";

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

            // Get all entity node IDs
            const entityNodeIds = workspace.nodes
                ?.filter(n => n.node && typeof n.node === 'object' && 'nodeType' in n.node && n.node.nodeType === 'entity')
                .map(n => n.nodeId) ?? [];

            // Get presigned URLs for all entity images
            const entityImageUrls = await aws.s3.CreateEntityImageGetUrls(input.gameId, entityNodeIds);

            return {
                ...workspace,
                entityImageUrls
            };
        }),

    getTemporary: publicProcedure
        .query(async () => {
            const { nodes, groups, templateGameId, entities } = GenerateTemplate(67, "squares");

            const entityImageUrls = await aws.s3.CreateTemplateEntityImageGetUrls(templateGameId, entities);

            return {
                gameId: 67,
                createdById: "1",
                template: "squares" as const,
                ide: "multyx" as const,
                groups,
                nodes,
                entityImageUrls,
                updatedAt: new Date(),
            };
        }),

    saveChanges: protectedProcedure
        .input(z.object({
            workspaceId: z.number().int(),
            additions: z.array(WorkspaceNodeSchema),
            deletions: z.array(z.string()),
            groupAdditions: z.array(WorkspaceGroupSchema).optional(),
            groupDeletions: z.array(z.string()).optional(),
            entityImageChanges: z.array(z.string()).optional(),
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
            const currentGroups = (workspace.groups) ?? [];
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

            // Update workspace groups
            await ctx.db.update(workspaces)
                .set({ groups: updatedGroups })
                .where(eq(workspaces.gameId, input.workspaceId));

            // Generate PUT URLs for entities being added/updated OR having explicit image changes
            const imageUpdateNodeIds = new Set<string>(input.entityImageChanges ?? []);
            input.additions
                .filter(n => n.nodeType === 'entity')
                .forEach(n => imageUpdateNodeIds.add(n.id));

            const entityImageUrls = await aws.s3.CreateEntityImagePutUrls(input.workspaceId, Array.from(imageUpdateNodeIds));

            return {
                success: errors.length === 0,
                entityImageUrls,
                errors: errors.length > 0 ? errors : undefined
            };
        }),


});


