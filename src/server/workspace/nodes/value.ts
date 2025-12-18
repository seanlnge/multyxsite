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
export const ValueType = ["number", "string", "boolean", "team", "object", "player", "agent", "list", "any", "function"] as const;

export type Value<T extends typeof ValueType[number] = typeof ValueType[number]> = (
    { isLiteral: false; type: T; operation: typeof OperationList[number]; parameters: (Value<T> | Variable)[] } |
    { isLiteral: true; type: T; value: T extends "number" ? number : T extends "boolean" ? boolean : string; }
) & { nodeType: "value" };

export const ValueTypeSchema = z.enum(ValueType);

export const ValueParameterInfo: Record<Value["type"], {
    description: string;
    bgColor: string;
    bgColorDark: string;
    shape: "square" | "hex" | "round";
}> = {
    number: {
        description: "A numeric value",
        bgColor: "bg-rose-400",
        bgColorDark: "bg-rose-500",
        shape: "round",
    },
    string: {
        description: "A string of text",
        bgColor: "bg-sky-400",
        bgColorDark: "bg-sky-500",
        shape: "round",
    },
    boolean: {
        description: "True or false",
        bgColor: "bg-purple-500",
        bgColorDark: "bg-purple-600",
        shape: "round",
    },
    any: {
        description: "Any primitive value (string, number, boolean)",
        bgColor: "bg-zinc-300",
        bgColorDark: "bg-zinc-500",
        shape: "round",
    },
    team: {
        description: "A team",
        bgColor: "bg-fuchsia-400",
        bgColorDark: "bg-fuchsia-600",
        shape: "hex",
    },
    object: {
        description: "An object",
        bgColor: "bg-indigo-400",
        bgColorDark: "bg-indigo-600",
        shape: "hex",
    },
    player: {
        description: "An individual player",
        bgColor: "bg-rose-400",
        bgColorDark: "bg-rose-600",
        shape: "hex",
    },
    agent: {
        description: "Either a player or team",
        bgColor: "bg-violet-400",
        bgColorDark: "bg-violet-600",
        shape: "hex",
    },
    list: {
        description: "A list of values",
        bgColor: "bg-amber-400",
        bgColorDark: "bg-amber-600",
        shape: "square",
    },
    function: {
        description: "A function",
        bgColor: "bg-violet-500",
        bgColorDark: "bg-violet-600",
        shape: "hex",
    },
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