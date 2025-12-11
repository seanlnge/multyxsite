import { z, type ZodType } from "zod";

// Recursive value node types used by workflow parameter expressions
export const ParameterValueNames = ["addition", "subtraction", "number", "string", "boolean"] as const;

export type ParameterValue<T extends typeof ParameterValueNames[number] = typeof ParameterValueNames[number]> = (
    T extends "addition" ? { name: "addition"; parameters: [ParameterValue, ParameterValue]; } :
    T extends "subtraction" ? { name: "subtraction"; parameters: [ParameterValue, ParameterValue]; } :
    T extends "number" ? { name: "number"; value: number; } :
    T extends "string" ? { name: "string"; value: string; } :
    T extends "boolean" ? { name: "boolean"; value: boolean; } :
    never
) & { nodeType: "value" };

export const ParameterValueSchema: ZodType<ParameterValue> = z.lazy(() =>
    z.discriminatedUnion("name", [
        z.object({
            name: z.literal("addition"),
            parameters: z.tuple([ParameterValueSchema, ParameterValueSchema]),
        }),
        z.object({
            name: z.literal("subtraction"),
            parameters: z.tuple([ParameterValueSchema, ParameterValueSchema]),
        }),
        z.object({
            name: z.literal("number"),
            value: z.number(),
        }),
        z.object({
            name: z.literal("string"),
            value: z.string(),
        }),
        z.object({
            name: z.literal("boolean"),
            value: z.boolean(),
        }),
    ]).and(z.object({ nodeType: z.literal("value") })),
);