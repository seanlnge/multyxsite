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
export const ValueType = ["number", "string", "boolean", "team", "object", "player", "agent", "list", "any"] as const;

export type Value<T extends typeof ValueType[number] = typeof ValueType[number]> = (
    { isLiteral: false; type: T; operation: typeof OperationList[number]; parameters: (Value<T> | Variable)[] } |
    { isLiteral: true; type: T; value: T extends "number" ? number : T extends "boolean" ? boolean : string; }
) & { nodeType: "value" };

export const ValueTypeSchema = z.enum(ValueType);

export const ValueParameterInfo: Record<Value["type"], { description: string; color: string }> = {
    number: { description: "A number", color: "ring-teal-400" },
    string: { description: "Text", color: "ring-sky-400" },
    boolean: { description: "True/false", color: "ring-slate-200" },
    team: { description: "A team reference", color: "ring-fuchsia-400" },
    object: { description: "An object reference", color: "ring-indigo-400" },
    player: { description: "A player reference", color: "ring-rose-400" },
    agent: { description: "An agent reference", color: "ring-violet-400" },
    list: { description: "A list", color: "ring-amber-400" },
    any: { description: "Any value", color: "ring-zinc-300" },
};

export const ValueSchema: ZodType<Value> = z.lazy(() =>
    z.discriminatedUnion("isLiteral", [
        z.object({
            isLiteral: z.literal(false),
            type: z.enum(ValueType),
            operation: z.enum(OperationList),
            parameters: z.array(z.lazy(() => z.union([ValueSchema, VariableSchema]))),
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
            parameters: z.array(z.lazy(() => z.union([ValueSchema, VariableSchema]))),
        }),
        z.object({
            isLiteral: z.literal(true),
            type: z.literal(type),
            value: z.union([z.number(), z.string(), z.boolean()]),
        }),
    ]).and(z.object({ nodeType: z.literal("value") })),
);

export type Variable = {
    nodeType: "variable";
    ownerNodeId: string;
    variableId: string;
    isSpawn: boolean;
};

export const VariableSchema = z.object({
    ownerNodeId: z.string(),
    variableId: z.string(),
    nodeType: z.literal("variable"),
    isSpawn: z.boolean(),
});

export const GenericVariableSchema = (isSpawn?: boolean) => z.object({
    ownerNodeId: z.string(),
    variableId: z.string(),
    nodeType: z.literal("variable"),
    isSpawn: z.literal(isSpawn ?? false),
});