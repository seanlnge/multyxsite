import { z, type ZodType } from "zod";

// Recursive value node types used by workflow parameter expressions
export const OperationList = [
    // Number operations
    "add", "subtract", "round", "toNumber",
    // String operations
    "concat", "substring", "toString",
    // Boolean operations
    "and", "or", "not", "equals", "greaterThan", "lessThan", "toBoolean"
] as const;
export const ValueType = ["number", "string", "boolean", "team", "object", "player", "agent", "list", "variable"] as const;

export type Value<T extends typeof ValueType[number] = typeof ValueType[number]> = (
    { isLiteral: false; type: T; operation: typeof OperationList[number]; parameters: Value<T>[] } |
    { isLiteral: true; type: T; value: T extends "number" ? number : T extends "boolean" ? boolean : string; }
) & { nodeType: "value" };

export const ValueTypeSchema = z.enum(ValueType);

export const ValueSchema: ZodType<Value> = z.lazy(() =>
    z.discriminatedUnion("isLiteral", [
        z.object({
            isLiteral: z.literal(false),
            type: z.enum(ValueType),
            operation: z.enum(OperationList),
            parameters: z.array(ValueSchema),
        }),
        z.object({
            isLiteral: z.literal(true),
            type: z.enum(ValueType),
            value: z.union([z.number(), z.string(), z.boolean()]),
        }),
    ]).and(z.object({ nodeType: z.literal("value") })),
);

export const GenericValueSchema = <T extends Value["type"]>(type: T) => z.lazy(() =>
    z.discriminatedUnion("isLiteral", [
        z.object({
            isLiteral: z.literal(false),
            type: z.literal(type),
            operation: z.enum(OperationList),
            parameters: z.array(ValueSchema),
        }),
        z.object({
            isLiteral: z.literal(true),
            type: z.literal(type),
            value: z.union([z.number(), z.string(), z.boolean()]),
        }),
    ]).and(z.object({ nodeType: z.literal("value") })),
);