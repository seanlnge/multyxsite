import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";
import { games, gamesToTags, tags } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";

export const tagsRouter = createTRPCRouter({
    update: protectedProcedure
        .input(z.object({
            gameId: z.number().int(),
            tags: z.array(z.string())
        }))
        .mutation(async ({ ctx, input }) => {
            // Ensure game exists and is made by session user
            const game = await ctx.db.query.games.findFirst({
                where: eq(games.id, input.gameId)
            });

            if(!game) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Game does not exist!"
            });

            if(game.createdById !== ctx.session.user.id) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Cannot update another user's game tags"
            });

            // Delete existing tags
            await ctx.db.delete(gamesToTags).where(eq(gamesToTags.gameId, game.id));
            
            // Insert new tags
            if (input.tags.length > 0) {
                // First ensure all tags exist in the tags table
                for (const tag of input.tags) {
                    await ctx.db.insert(tags).values({ tag }).onConflictDoNothing();
                }
                
                // Then create the relationships
                await ctx.db.insert(gamesToTags).values(
                    input.tags.map(tag => ({
                        gameId: game.id,
                        tag
                    }))
                );
            }
        })
}); 