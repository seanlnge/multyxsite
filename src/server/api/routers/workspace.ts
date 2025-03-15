import { z } from "zod";
import { and, eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure,
    publicProcedure
} from "~/server/api/trpc";

import { games, Workspace, workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { GetClientFiles, GetServerFiles, StoreChanges, type Template } from "~/server/workspace";
import { GetProminentLanguage } from '../../workspace/utils';
import { aws } from "~/server/aws";

export const workspaceRouter = createTRPCRouter({
    getFileStore: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            if(!Number.isInteger(input.gameId)) return null;

            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.gameId, input.gameId)
            });
            if(workspace?.createdById !== ctx.session.user.id) return null;

            return {
                server: {
                    gets: await aws.s3.CreatePresignedGets(input.gameId, "server"),
                    puts: await aws.s3.CreatePresignedPuts(input.gameId, "server"),
                },
                client: {
                    gets: await aws.s3.CreatePresignedGets(input.gameId, "client"),
                    puts: await aws.s3.CreatePresignedPuts(input.gameId, "client")
                }
            };
        }),

    getStatistics: publicProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            if(!Number.isInteger(input.gameId)) return null;

            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.gameId, input.gameId)
            });
            if(!workspace) return null;
            
            return GetProminentLanguage(workspace.serverFiles);
        }),

    save: protectedProcedure
        .input(z.object({
            gameId: z.number(),
            clientChanges: z.array(z.object({
                path: z.array(z.string()),
                content: z.string().optional(),
                status: z.enum(["updated", "created", "deleted"])
            })),
            serverChanges: z.array(z.object({
                path: z.array(z.string()),
                content: z.string().optional(),
                status: z.enum(["updated", "created", "deleted"])
            })),
        }))
        .mutation(async ({ ctx, input }) => {
            const user = ctx.session.user;
            
            const workspace = await ctx.db.query.workspaces.findFirst({
                where: and(
                    eq(workspaces.gameId, input.gameId),
                    eq(workspaces.createdById, user.id)
                )
            });
            if(!workspace) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Workspace does not exist in your games"
            });

            StoreChanges(input.serverChanges, workspace.serverFiles);
            StoreChanges(input.clientChanges, workspace.clientFiles);

            await ctx.db.update(workspaces).set({
                serverFiles: workspace.serverFiles,
                clientFiles: workspace.clientFiles
            }).where(
                and(
                    eq(workspaces.gameId, input.gameId),
                    eq(workspaces.createdById, user.id)
                )
            );
        }),
    
    create: protectedProcedure
        .input(z.object({
            gameId: z.number(),
            githubRepo: z.object({
                clientRepo: z.string(),
                serverRepo: z.string()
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
                message: "game does not exist in your games"
            });

            if(input.githubRepo) {

            } else {
                const clientFiles = GetClientFiles(input.template as Template);
                const serverFiles = GetServerFiles(input.template as Template);

                const workspace = await ctx.db.insert(workspaces).values({
                    gameId: input.gameId,
                    createdById: user.id,
                    clientFiles: clientFiles,
                    serverFiles: serverFiles
                } as any).returning();

                return { workspace: workspace[0], error: null };         
            }
        })
});