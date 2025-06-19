import { z } from "zod";
import { and, asc, desc, eq, sql } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { deployments, Game, games, tags, workspaceNodes, workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { aws } from "~/server/aws";
import { TRPCClientError } from "@trpc/client";
import { getTableColumns } from "drizzle-orm";
import { Templates, Template, GenerateTemplate } from "~/lib/templates";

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
                with: { tags: true } as Record<string, any>
            };
            if(input.deployment) config.with.deployment = true;
            if(input.workspace) config.with.workspace = true;
            if(input.creator) config.with.creator = true;

            return await ctx.db.query.games.findFirst(config) as Game;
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

            if(!input.search) return await ctx.db.select().from(games)
                .orderBy(order)
                .limit(input.quantity)
                .where(eq(games.status, "running"));

            const matchQuery = sql`(
                setweight(to_tsvector('english', ${games.name}), 'A') ||
                setweight(to_tsvector('english', ${games.tagline}), 'B') ||
                setweight(to_tsvector('english', ${games.description}), 'C')
            ), to_tsquery('english', ${input.search})`;

            return await ctx.db.select({
                ...getTableColumns(games),
                rank: sql`ts_rank(${matchQuery})`,
            }).from(games)
                .limit(input.quantity)
                .where(and(
                    eq(games.status, "running"),
                    sql`(
                        setweight(to_tsvector('english', ${games.name}), 'A') ||
                        setweight(to_tsvector('english', ${games.tagline}), 'B') ||
                        setweight(to_tsvector('english', ${games.description}), 'C')
                    ) @@ to_tsquery('english', ${input.search})`,
                )).orderBy((t) => [order, desc(t.rank)]);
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
                with: { tags: true } as Record<string, any>
            };

            if(input.deployment) config.with.deployment = true;
            if(input.workspace) config.with.workspace = true;

            return await ctx.db.query.games.findMany(config) as Game[];
        }),

    createTraditional: protectedProcedure
        .input(z.object({
            name: z.string().max(64),
            tagline: z.string().max(256).optional(),
            description: z.string().max(4096).optional(),
            githubRepo: z.object({
                repo: z.string(),
                githubUsername: z.string(),
                clientPath: z.string(),
                serverPath: z.string(),
                githubBranch: z.string()
            }).optional(),
            template: z.enum(Object.keys(Templates) as [keyof typeof Templates]).default("basic")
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

            if(input.githubRepo) {
                // Check if GitHub repository exists and is accessible
                try {
                    const repoResponse = await fetch(`https://api.github.com/repos/${input.githubRepo.githubUsername}/${input.githubRepo.repo}`);
                    if (!repoResponse.ok) throw new TRPCClientError("GitHub repository not found or inaccessible");
                } catch (error) {
                    throw new TRPCError({
                        code: "INTERNAL_SERVER_ERROR",
                        message: "Failed to verify GitHub repository"
                    });
                }

                try {
                    // Pull client code from GitHub
                    await aws.lambda.PullFromGitHub(
                        gameId,
                        "client",
                        input.githubRepo.githubUsername,
                        input.githubRepo.repo,
                        input.githubRepo.clientPath,
                        input.githubRepo.githubBranch
                    );

                    // Pull server code from GitHub
                    await aws.lambda.PullFromGitHub(
                        gameId,
                        "server",
                        input.githubRepo.githubUsername,
                        input.githubRepo.repo,
                        input.githubRepo.serverPath,
                        input.githubRepo.githubBranch
                    );

                    await ctx.db.insert(workspaces).values({
                        gameId,
                        createdById: user.id,
                        ide: "traditional",
                        nodeFlow: []
                    });
                } catch (error) {
                    throw new TRPCError({
                        code: "INTERNAL_SERVER_ERROR",
                        message: error instanceof Error ? error.message : "Failed to pull from GitHub"
                    });
                }
            } else {
                const template = input.template as Template;
                await aws.s3.CopyTemplate(gameId, template);

                await ctx.db.insert(workspaces).values({
                    gameId,
                    createdById: user.id,
                    ide: "traditional",
                    nodeFlow: []
                });
            }

            return { id: gameId };
        }),

    createMultyx: protectedProcedure
        .input(z.object({
            name: z.string().max(64),
            tagline: z.string().max(256).optional(),
            description: z.string().max(4096).optional(),
            template: z.enum(Object.keys(Templates) as [keyof typeof Templates]).default("basic")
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

            const template = GenerateTemplate(input.template);

            await ctx.db.insert(workspaces).values({
                gameId,
                createdById: user.id,
                ide: "multyx",
                nodeFlow: template.flow
            });

            // Parse nodes to match db schema
            const nodes = template.nodes.map((node) => {
                const { code, ...rest } = node;
                return {
                    ...rest,
                    workspaceId: gameId
                }
            });
            
            // Store template to s3
            await aws.s3.StoreTemplate(gameId, template);

            // Store nodes to db
            await ctx.db.insert(workspaceNodes).values(nodes);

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

            const exists = await ctx.db.query.games.findFirst({
                where: and(
                    eq(games.createdById, user.id),
                    eq(games.id, input.gameId)
                )
            });
            if(!exists) throw new TRPCClientError("You do not have permission to delete this game");

            await ctx.db.delete(deployments).where(eq(deployments.gameId, input.gameId));
            await ctx.db.delete(workspaces).where(eq(workspaces.gameId, input.gameId));
            await ctx.db.delete(games).where(eq(games.id, input.gameId));
        })
});