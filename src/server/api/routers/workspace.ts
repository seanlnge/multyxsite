import { z } from "zod";
import { and, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { games, Workspace, workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { type Template } from "~/server/workspace";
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
    
    create: protectedProcedure
        .input(z.object({
            gameId: z.number(),
            githubRepo: z.object({
                repo: z.string(),
                githubUsername: z.string(),
                clientPath: z.string(),
                serverPath: z.string(),
                githubBranch: z.string().default("main")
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
                message: "Game does not exist in your games"
            });

            if(input.githubRepo) {
                // Check if GitHub repository exists and is accessible
                try {
                    const repoResponse = await fetch(`https://api.github.com/repos/${input.githubRepo.githubUsername}/${input.githubRepo.repo}`);
                    if (!repoResponse.ok) throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: "GitHub repository not found or inaccessible"
                    });
                } catch (error) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: "Failed to verify GitHub repository"
                    });
                }

                try {
                    // Pull client code from GitHub
                    await aws.lambda.PullFromGitHub(
                        input.gameId,
                        "client",
                        input.githubRepo.githubUsername,
                        input.githubRepo.repo,
                        input.githubRepo.clientPath,
                        input.githubRepo.githubBranch
                    );

                    // Pull server code from GitHub
                    await aws.lambda.PullFromGitHub(
                        input.gameId,
                        "server",
                        input.githubRepo.githubUsername,
                        input.githubRepo.repo,
                        input.githubRepo.serverPath,
                        input.githubRepo.githubBranch
                    );

                    const workspace = await ctx.db.insert(workspaces).values({
                        gameId: input.gameId,
                        createdById: user.id
                    }).returning();

                    return { workspace: workspace[0], error: null };
                } catch (error) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: error instanceof Error ? error.message : "Failed to pull from GitHub"
                    });
                }
            } else {
                const template = input.template as Template;
                await aws.s3.CopyTemplate(input.gameId, template);

                const workspace = await ctx.db.insert(workspaces).values({
                    gameId: input.gameId,
                    createdById: user.id
                }).returning();

                return { workspace: workspace[0], error: null };         
            }
        })
});