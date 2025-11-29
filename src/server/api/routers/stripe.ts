import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { eq } from "drizzle-orm";
import { checkoutSessions, creators, notifications } from "~/server/db/schema";
import { TRPCError } from "@trpc/server";
import { Stripe } from "stripe";
import { env } from "~/env";
import { db } from "~/server/db";

const stripe = new Stripe(env.STRIPE_SECRET_KEY);

const PRICE_ID_MAP = {
    "standard": "price_1SYaSRQ25yZIN2QVLGEvOVAB",
    "premium": "price_",
    "price_1SYaSRQ25yZIN2QVLGEvOVAB": "standard",
    "price_": "premium"
} as const;

export const stripeRouter = createTRPCRouter({
    createCheckoutSession: protectedProcedure
        .input(z.object({
            tier: z.enum(["standard", "premium"])
        }))
        .mutation(async ({ ctx, input }) => {
            const checkoutSession = await stripe.checkout.sessions.create({
                payment_method_types: ["card"],
                mode: "subscription",
                ui_mode: "embedded",
                line_items: [
                    {
                        adjustable_quantity: { enabled: true },
                        price: PRICE_ID_MAP[input.tier],
                        quantity: 1,
                    },
                ],
                return_url: `${ctx.headers.get('origin')}/success?id={CHECKOUT_SESSION_ID}`,
            });

            await db.insert(checkoutSessions).values({
                checkoutId: checkoutSession.id,
                status: "open"
            });
            
            return checkoutSession.client_secret;
        }),

    redeemTokens: protectedProcedure
        .input(z.object({
            checkoutId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            const checkoutSession = await stripe.checkout.sessions.retrieve(input.checkoutId);
            if(checkoutSession.payment_status != "paid") return new TRPCError({
                code: "BAD_REQUEST",
                message: "Checkout session has not completed yet"
            });

            const dbCheckout = await db.query.checkoutSessions.findFirst({
                where: eq(checkoutSessions.checkoutId, input.checkoutId)
            });
            if(!dbCheckout || dbCheckout.status == "complete") return new TRPCError({
                code: "BAD_REQUEST",
                message: "Checkout session does not exist"
            });

            const creator = await db.query.creators.findFirst({
                where: eq(creators.id, ctx.session.user.id)
            });
            if(!creator) return new TRPCError({
                code: "BAD_REQUEST",
                message: "User does not exist"
            });

            const listItems = await stripe.checkout.sessions.listLineItems(input.checkoutId);
            const tokens = listItems.data.reduce((a, item) => {
                if(!item.price?.id) return 0;
                const tokens = item.quantity;
                if(typeof tokens !== "number") return 0;
                return a + tokens;
            }, 0);
            
            await db.update(creators).set({
                deployTokens: creator.deployTokens + tokens
            }).where(eq(creators.id, creator.id));

            await db.update(checkoutSessions).set({
                status: "complete"
            }).where(eq(checkoutSessions.checkoutId, input.checkoutId));

            await db.insert(notifications).values({
                userId: creator.id,
                title: "Tokens Redeemed",
                message: `You have redeemed ${tokens} deploy tokens`
            });
            return { status: "success", tokenTotal: creator.deployTokens + tokens }
        })
});