import { z } from "zod";
import { and, asc, desc, eq, sql } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { deployments, games, gamesToTags, tags, workspaceNodes, workspaces } from "~/server/db/schema";
import type { Game } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { aws } from "~/server/aws";
import { TRPCClientError } from "@trpc/client";
import { getTableColumns } from "drizzle-orm";
import { GenerateTemplate, TemplateNames } from "~/server/workspace/templates";
import { CheckDeployFlowStatus } from "~/server/aws/sfn";
import { GetRunningGameData } from "~/server/aws/redis";

export const gameRouter = createTRPCRouter({
    get: publicProcedure
        .input(z.object({
            gameId: z.number().int(),
            deployment: z.boolean().default(true),
            workspace: z.boolean().default(false),
            creator: z.boolean().default(false)
        }))
        .query(async ({ ctx, input }) => {
            const config = {
                where: eq(games.id, input.gameId),
                with: { tags: true } as Record<string, unknown>
            };
            if(input.deployment) config.with.deployment = true;
            if(input.workspace) config.with.workspace = true;
            if(input.creator) config.with.creator = true;
            config.with.tags = true;

            return await ctx.db.query.games.findFirst(config) as Game;
        }),
    
    checkNameAvailability: protectedProcedure
        .input(z.object({ name: z.string() }))
        .query(async ({ ctx, input }) => {
            const game = await ctx.db.query.games.findFirst({
                where: eq(games.name, input.name),
                columns: { id: true }
            });

            return !game;
        }),

    getPresignedImageGetUrl: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            const game = await ctx.db.query.games.findFirst({
                where: eq(games.id, input.gameId)
            });

            if(!game) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Game does not exist"
            });

            const getUrl = await aws.s3.GetPresignedImageGetUrl(game.id);
            return getUrl;
        }),

    getPresignedImagePutUrl: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            const game = await ctx.db.query.games.findFirst({
                where: eq(games.id, input.gameId)
            });

            if(!game) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Game does not exist"
            });

            if(game.createdById != ctx.session.user.id) throw new TRPCError({
                code: "FORBIDDEN",
                message: "You do not have permission to access this game"
            });

            const putUrl = await aws.s3.GetPresignedImagePutUrl(game.id);
            return putUrl;
        }),

    getStatus: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            const status = await ctx.db.select({
                status: games.status
            }).from(games).where(eq(games.id, input.gameId)).limit(1);

            if(!status) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Game does not exist"
            });

            // Check the two unstable deployment states to see if changes have been made
            if(status[0]?.status == "building") {
                const response = await CheckDeployFlowStatus(input.gameId);
                if(response?.status == "SUCCEEDED") {
                    await ctx.db.update(games).set({ status: "running" }).where(eq(games.id, input.gameId));
                    return "running";
                }

                const invalid = response?.status == "FAILED" || response?.status == "ABORTED";
                if(!invalid) return "building";

                const game = await ctx.db.query.games.findFirst({
                    where: eq(games.id, input.gameId)
                });
                if(!game) throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Game does not exist"
                });
                await ctx.db.update(games).set({ status: "failed" }).where(eq(games.id, input.gameId));
                return "failed";
            }

            if(status[0]?.status == "stopping") {
                const response = await CheckDeployFlowStatus(input.gameId);
                if(response?.status == "SUCCEEDED") {
                    await ctx.db.update(games).set({ status: "running" }).where(eq(games.id, input.gameId));
                    return "running";
                }
                if(response?.status == "FAILED") {
                    await ctx.db.update(games).set({ status: "failed" }).where(eq(games.id, input.gameId));
                    return "failed";
                }
                return "stopping";
            }

            if(status[0]?.status == "running") {
                const gameData = await GetRunningGameData(input.gameId);
                if(!gameData) {
                    await ctx.db.update(games).set({ status: "stopped" }).where(eq(games.id, input.gameId));
                    return "stopped";
                }
            }

            return status[0]?.status;
        }),
    
    getGames: publicProcedure
        .input(z.object({
            quantity: z.number().min(1).max(48).default(12),
            sortBy: z.enum(["popular", "unpopular", "newest", "oldest"]).optional().default("popular"),
            search: z.string().optional()
        }))
        .query(async ({ ctx, input }) => {
            const order = input.sortBy == "popular" ? desc(games.createdAt)
            : input.sortBy == "unpopular" ? asc(games.createdAt)
            : input.sortBy == "newest" ? desc(games.updatedAt)
            : asc(games.updatedAt);

            if(!input.search) {
                return await ctx.db
                    .select({
                        ...getTableColumns(games),
                        tags: sql<string[]>`coalesce(array_agg(${tags.tag}) filter (where ${tags.tag} is not null), '{}')`,
                    })
                    .from(games)
                    .leftJoin(gamesToTags, eq(gamesToTags.gameId, games.id))
                    .leftJoin(tags, eq(tags.tag, gamesToTags.tag))
                    .where(eq(games.status, "running"))
                    .groupBy(games.id)
                    .orderBy(order)
                    .limit(input.quantity);
            }
                
            const matchQuery = sql`(
                setweight(to_tsvector('english', ${games.name}), 'A') ||
                setweight(to_tsvector('english', ${games.tagline}), 'B') ||
                setweight(to_tsvector('english', ${games.description}), 'C')
            ), to_tsquery('english', ${input.search})`;

            return await ctx.db.select({
                ...getTableColumns(games),
                rank: sql`ts_rank(${matchQuery})`,
                tags: sql<string[]>`coalesce(array_agg(${tags.tag}) filter (where ${tags.tag} is not null), '{}')`,
            }).from(games)
                .leftJoin(gamesToTags, eq(gamesToTags.gameId, games.id))
                .leftJoin(tags, eq(tags.tag, gamesToTags.tag))
                .limit(input.quantity)
                .where(and(
                    eq(games.status, "running"),
                    sql`(
                        setweight(to_tsvector('english', ${games.name}), 'A') ||
                        setweight(to_tsvector('english', ${games.tagline}), 'B') ||
                        setweight(to_tsvector('english', ${games.description}), 'C')
                    ) @@ to_tsquery('english', ${input.search})`,
                ))
                .groupBy(games.id)
                .orderBy((t) => [order, desc(t.rank)]);
        }),

    getAll: publicProcedure
        .input(z.object({
            userId: z.string(),
            quantity: z.number().min(1).max(10).default(5),
            deployment: z.boolean().default(true),
            workspace: z.boolean().default(false)
        }))
        .query(async ({ ctx, input }) => {
            const config = {
                orderBy: [desc(games.createdAt)],
                where: eq(games.createdById, input.userId),
                limit: input.quantity,
                with: { tags: true } as Record<string, unknown>
            };

            if(input.deployment) config.with.deployment = true;
            if(input.workspace) config.with.workspace = true;

            return await ctx.db.query.games.findMany(config) as Game[];
        }),



    create: protectedProcedure
        .input(z.object({
            name: z.string().max(64),
            tagline: z.string().max(256).optional(),
            description: z.string().max(4096).optional(),
            template: z.enum(TemplateNames).default("empty")
        }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;
            
            const exists = await ctx.db.query.games.findFirst({
                where: and(
                    eq(games.createdById, user.id),
                    eq(games.name, input.name)
                )
            });
            if(exists) throw new TRPCClientError("You already have a game with this name");

            const inserted = await ctx.db.insert(games).values({
                name: input.name,
                createdById: user.id,
                tagline: input.tagline,
                description: input.description
            }).returning();
            const gameId = inserted[0]?.id;

            if(!gameId) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Failed to create game"
            });

            const template = GenerateTemplate(gameId, input.template);

            // Store workspace to db
            await ctx.db.insert(workspaces).values({
                gameId,
                createdById: user.id,
                template: input.template,
                ide: "multyx",
                groups: template.groups,
            });

            // Copy template code into new game
            await aws.s3.CopyTemplateEntities(template.templateGameId, gameId, template.entities);

            // Store nodes to db
            await ctx.db.insert(workspaceNodes).values(template.nodes);

            return { id: gameId };
        }),

    update: protectedProcedure
        .input(z.object({
            gameId: z.number().int(),
            name: z.string().max(64).optional(),
            tagline: z.string().max(256).optional(),
            description: z.string().max(4096).optional()
        }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;  

            const exists = await ctx.db.query.games.findFirst({
                where: and(
                    eq(games.createdById, user.id),
                    eq(games.id, input.gameId)
                )
            });
            if(!exists) throw new TRPCClientError("You do not have permission to update this game");

            await ctx.db.update(games).set({
                name: input.name,
                tagline: input.tagline,
                description: input.description
            }).where(eq(games.id, input.gameId));

            return { id: input.gameId, error: null };
        }),

    delete: protectedProcedure
        .input(z.object({ gameId: z.number().int() }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;

            const game = await ctx.db.query.games.findFirst({
                where: and(
                    eq(games.createdById, user.id),
                    eq(games.id, input.gameId)
                ),
            });
            if(!game) throw new TRPCClientError("You do not have permission to delete this game");

            if(game.status == "running" || game.status == "paused") {
                await aws.sfn.StartUndeployFlow(input.gameId, true);
            }
            await ctx.db.delete(deployments).where(eq(deployments.gameId, input.gameId));
            await ctx.db.delete(workspaceNodes).where(eq(workspaceNodes.workspaceId, input.gameId));
            await ctx.db.delete(workspaces).where(eq(workspaces.gameId, input.gameId));
            await ctx.db.delete(games).where(eq(games.id, input.gameId));
        })
});