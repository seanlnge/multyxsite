import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";
import { eq } from "drizzle-orm";
import { users } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";

export const profileRouter = createTRPCRouter({
    get: publicProcedure
        .input(z.object({ userId: z.string() }))
        .query(async ({ ctx, input }) => {
            const user = await ctx.db.query.users.findFirst({
                where: eq(users.id, input.userId)
            });

            return user ?? null;
        }),
    setUsername: publicProcedure
        .input(z.object({ username: z.string() }))
        .mutation(async ({ ctx, input }) => {
            if(!ctx.session) return new TRPCError({ code: "BAD_REQUEST", message: "Invalid context session" });

            await ctx.db.update(users)
                .set({ name: input.username })
                .where(eq(users.id, ctx.session.user.id));
        })
});