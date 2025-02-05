import { z } from "zod";
import { eq } from "drizzle-orm";

import {
    createTRPCRouter,
    protectedProcedure
} from "~/server/api/trpc";

import { workspaces } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { GetClientFiles, GetFromGithub, GetServerFiles, type Template } from "~/server/workspace";

export const workspaceRouter = createTRPCRouter({
    get: protectedProcedure
        .input(z.object({ gameId: z.number() }))
        .query(async ({ ctx, input }) => {
            if(!Number.isInteger(input.gameId)) return null;

            const workspace = await ctx.db.query.workspaces.findFirst({
                where: eq(workspaces.gameId, input.gameId)
            });

            if(workspace?.createdById !== ctx.session.user.id) return null;
            
            return workspace ?? null;
        }),
    
    create: protectedProcedure
        .input(z.object({
            gameId: z.number(),
            githubRepo: z.object({
                owner: z.string(),
                repo: z.string(),
                branch: z.string().default("main")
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

            if(input.githubRepo) {

            } else {
                const clientFiles = GetClientFiles(input.template as Template | undefined);
                const serverFiles = GetServerFiles(input.template as Template | undefined);

                const workspace = await ctx.db.insert(workspaces).values({ 
                    gameId: input.gameId,
                    createdById: user.id,
                    clientFiles: clientFiles,
                    serverFiles: serverFiles
                }).returning();

                return { workspace: workspace[0], error: null };         
            }
        })
});