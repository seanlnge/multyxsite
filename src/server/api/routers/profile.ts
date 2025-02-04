import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";
import { eq } from "drizzle-orm";
import { users } from "~/server/db/schema";

export const profileRouter = createTRPCRouter({
    get: publicProcedure
        .input(z.object({ userId: z.string() }))
        .query(async ({ ctx, input }) => {
            const user = await ctx.db.query.users.findFirst({
                where: eq(users.id, input.userId)
            });

            return user ?? null;
        }),
    setUsername: protectedProcedure
        .input(z.object({ username: z.string() }))
        .mutation(async ({ ctx, input }) => {
            if(input.username.length > 255) return null;

            await ctx.db.update(users)
                .set({
                    displayName: input.username,
                    setupComplete: true
                })
                .where(eq(users.id, ctx.session.user.id));
        })
});