import { gameRouter } from "~/server/api/routers/game";
import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";
import { profileRouter } from "./routers/profile";
import { deployRouter } from "./routers/deployment";
import { workspaceRouter } from "./routers/workspace/workspace";
import { stripeRouter } from "./routers/stripe";
import { tagsRouter } from "./routers/tags";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
    game: gameRouter,
    profile: profileRouter,
    deploy: deployRouter,
    workspace: workspaceRouter,
    stripe: stripeRouter,
    tags: tagsRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 * @example
 * const trpc = createCaller(createContext);
 * const res = await trpc.post.all();
 *       ^? Post[]
 */
export const createCaller = createCallerFactory(appRouter);
