import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";
import { eq } from "drizzle-orm";
import { users } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";

export const profileRouter = createTRPCRouter({
    getByName: publicProcedure
        .input(z.object({ displayName: z.string() }))
        .query(async ({ ctx, input }) => {
            const user = await ctx.db.query.users.findFirst({
                where: eq(users.displayName, input.displayName)
            });

            return user ?? null;
        }),

    getById: publicProcedure
        .input(z.object({ userId: z.string() }))
        .query(async ({ ctx, input }) => {
            const user = await ctx.db.query.users.findFirst({
                where: eq(users.id, input.userId)
            });

            return user ?? null;
        }),

    setUsername: protectedProcedure
        .input(z.object({ displayName: z.string().max(256) }))
        .mutation(async ({ ctx, input }) => {
            const nameExists = await ctx.db.query.users.findFirst({
                where: eq(users.displayName, input.displayName)
            });
            if(nameExists) throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Display name already exists"
            });

            await ctx.db.update(users)
                .set({
                    displayName: input.displayName,
                    setupComplete: true
                })
                .where(eq(users.id, ctx.session.user.id));
        })
});