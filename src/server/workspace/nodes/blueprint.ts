import { z } from "zod";

export const WorkspaceLoopSchema = z.object({
    iterableExpression: z.string(), // TS expression that yields an iterable
    context: z.object({
        name: z.string().default("element"),
        type: z.string().default("any"),
    }),
    body: z.string().optional(), // node id for loop body
    then: z.string().optional(), // optional node after loop completes
});