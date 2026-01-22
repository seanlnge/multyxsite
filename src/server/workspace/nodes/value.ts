import { z, type ZodType } from "zod";

export const ValueType = ["number", "string", "boolean", "team", "entity", "player", "ui", "agent", "any", "function", "vector"] as const;

export type Value<T extends ValueType = ValueType> = (
    {
        isLiteral: false;
        type: T;
        operation: typeof OperationList[number];
        parameters: (Value | ListValue<T> | Variable)[];
    } |
    {
        isLiteral: true;
        type: T;
        value: T extends "number" ? number : T extends "boolean" ? boolean : T extends "vector" ? never : string;
    }
) & { nodeType: "value" };

export const ValueParameterInfo: Record<ValueType | "list", {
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
        bgColor: "bg-orange-400",
        bgColorDark: "bg-orange-500",
        shape: "round",
    },
    boolean: {
        description: "True or false",
        bgColor: "bg-pink-500",
        bgColorDark: "bg-pink-600",
        shape: "round",
    },
    any: {
        description: "Any primitive value (string, number, boolean)",
        bgColor: "bg-zinc-400",
        bgColorDark: "bg-zinc-500",
        shape: "round",
    },
    team: {
        description: "A team",
        bgColor: "bg-indigo-400",
        bgColorDark: "bg-indigo-600",
        shape: "hex",
    },
    entity: {
        description: "An entity",
        bgColor: "bg-emerald-400",
        bgColorDark: "bg-emerald-600",
        shape: "hex",
    },
    ui: {
        description: "A UI element",
        bgColor: "bg-blue-400",
        bgColorDark: "bg-blue-600",
        shape: "hex",
    },
    player: {
        description: "An individual player",
        bgColor: "bg-violet-500",
        bgColorDark: "bg-violet-600",
        shape: "hex",
    },
    agent: {
        description: "Either a player or team",
        bgColor: "bg-fuchsia-500",
        bgColorDark: "bg-fuchsia-600",
        shape: "hex",
    },
    function: {
        description: "A function",
        bgColor: "bg-cyan-500",
        bgColorDark: "bg-cyan-600",
        shape: "hex",
    },
    vector: {
        description: "A 2D vector",
        bgColor: "bg-pink-400",
        bgColorDark: "bg-pink-500",
        shape: "round",
    },
    list: {
        description: "A list of values",
        bgColor: "bg-amber-400",
        bgColorDark: "bg-amber-500",
        shape: "square",
    },
};

export type OperationVariant = {
    operation: string;
    description: string;
    visibleString: (string | number)[];

    // the list of allowed types for the operation's parameters
    generics: [(ParameterType | number[])[], ...(ParameterType | number[])[][]];
    // the list of parameter indices for the operation's parameters
    parameters: [number, ...number[]];
};

export const OperationVariants = {
    "number": [
        {
            operation: "add",
            description: "Add two numbers together",
            visibleString: [0, "+", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "subtract",
            description: "Subtract two numbers",
            visibleString: [0, "-", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "multiply",
            description: "Multiply two numbers",
            visibleString: [0, "*", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "divide",
            description: "Divide two numbers",
            visibleString: [0, "/", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "modulo",
            description: "Remainder of division",
            visibleString: [0, "modulo", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "round",
            description: "Round the value to the nearest integer",
            visibleString: ["round", 0],
            generics: [["number"]],
            parameters: [0],
        },
        {
            operation: "abs",
            description: "Absolute value of a number",
            visibleString: ["positive ", 0],
            generics: [["number"]],
            parameters: [0],
        },
        {
            operation: "floor",
            description: "Round down to the nearest integer",
            visibleString: [0, "rounded down"],
            generics: [["number"]],
            parameters: [0],
        },
        {
            operation: "ceil",
            description: "Round up to the nearest integer",
            visibleString: [0, "rounded up"],
            generics: [["number"]],
            parameters: [0],
        },
        {
            operation: "sqrt",
            description: "Square root of a number",
            visibleString: ["square root of", 0],
            generics: [["number"]],
            parameters: [0],
        },
        {
            operation: "power",
            description: "Raise a number to a power",
            visibleString: [0, "to the power of", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "sin",
            description: "Sine of an angle in degrees",
            visibleString: ["sin", 0],
            generics: [["number"]],
            parameters: [0],
        },
        {
            operation: "cos",
            description: "Cosine of an angle in degrees",
            visibleString: ["cos", 0],
            generics: [["number"]],
            parameters: [0],
        },
        {
            operation: "toNumber",
            description: "Convert a value to a number",
            visibleString: ["turn", 0, "into a number"],
            generics: [["string", "boolean"]],
            parameters: [0],
        },
        {
            operation: "random",
            description: "Generate a random number between two numbers",
            visibleString: ["random real between", 0, "and", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "randomInt",
            description: "Generate a random integer between two numbers",
            visibleString: ["random integer between", 0, "and", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "getDirection",
            description: "Get the direction of a vector",
            visibleString: ["direction of x", 0, "and y", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "getX",
            description: "Get the X coordinate of a vector",
            visibleString: ["x of", 0],
            generics: [["vector"]],
            parameters: [0],
        },
        {
            operation: "getY",
            description: "Get the Y coordinate of a vector",
            visibleString: ["y of", 0],
            generics: [["vector"]],
            parameters: [0],
        },
        {
            operation: "distance",
            description: "Get the distance between two vectors",
            visibleString: ["distance between", 0, "and", 1],
            generics: [["vector"]],
            parameters: [0, 0],
        },
        {
            operation: "length",
            description: "Get the number of items in a list",
            visibleString: ["length of list", 0],
            generics: [[{ itemType: "any", nodeType: "list" }]],
            parameters: [0],
        },
        {
            operation: "magnitude",
            description: "Length of a vector",
            visibleString: ["length of vector", 0],
            generics: [["vector"]],
            parameters: [0],
        },
    ],
    "string": [
        {
            operation: "concat",
            description: "Concatenate two strings together",
            visibleString: [0, "+", 1],
            generics: [["string"]],
            parameters: [0, 0],
        },
        {
            operation: "substring",
            description: "Get a portion of a string",
            visibleString: [0, "[", 1, ":", 2, "]"],
            generics: [["string"], ["number"]],
            parameters: [0, 1, 1],
        },
        {
            operation: "toString",
            description: "Convert a value to a string",
            visibleString: [0],
            generics: [["number", "boolean"]],
            parameters: [0],
        },
        {
            operation: "getId",
            description: "Get an object's unique ID",
            visibleString: ["id of", 0],
            generics: [["player", "entity", "ui"]],
            parameters: [0],
        },
    ],
    "boolean": [
        {
            operation: "and",
            description: "Logical AND of two booleans",
            visibleString: [0, "and", 1],
            generics: [["boolean"]],
            parameters: [0, 0],
        },
        {
            operation: "or",
            description: "Logical OR of two booleans",
            visibleString: [0, "or", 1],
            generics: [["boolean"]],
            parameters: [0, 0],
        },
        {
            operation: "not",
            description: "Logical NOT of a boolean",
            visibleString: ["not", 0],
            generics: [["boolean"]],
            parameters: [0],
        },
        {
            operation: "equals",
            description: "Check if two values are equal",
            visibleString: [0, "is equal to", 1],
            generics: [["any"]],
            parameters: [0, 0],
        },
        {
            operation: "notEquals",
            description: "Check if two values are not equal",
            visibleString: [0, "is not equal to", 1],
            generics: [["any"]],
            parameters: [0, 0],
        },
        {
            operation: "greaterThan",
            description: "Check if the first value is greater than the second",
            visibleString: [0, ">", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "lessThan",
            description: "Check if the first value is less than the second",
            visibleString: [0, "<", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "toBoolean",
            description: "Convert a value to a boolean",
            visibleString: [0],
            generics: [["number", "string"]],
            parameters: [0],
        },
        {
            operation: "contains",
            description: "Check if a list contains a value",
            visibleString: [0, "contains", 1, "?"],
            generics: [[{ itemType: "any", nodeType: "list" }], ["any"]],
            parameters: [0, 1],
        },
    ],
    "team": [],
    "entity": [],
    "player": [],
    "ui": [],
    "agent": [],
    "any": [],
    "function": [],
    "vector": [
        {
            operation: "vector",
            description: "Create a vector from x and y",
            visibleString: ["x:", 0, "y:", 1],
            generics: [["number"]],
            parameters: [0, 0],
        },
        {
            operation: "add",
            description: "Add two vectors together",
            visibleString: [0, "+", 1],
            generics: [["vector"]],
            parameters: [0, 0],
        },
        {
            operation: "subtract",
            description: "Subtract two vectors",
            visibleString: [0, "-", 1],
            generics: [["vector"]],
            parameters: [0, 0],
        },
        {
            operation: "multiply",
            description: "Multiply a vector by a number",
            visibleString: [0, "*", 1],
            generics: [["vector"], ["number"]],
            parameters: [0, 1],
        },
        {
            operation: "divide",
            description: "Divide a vector by a number",
            visibleString: [0, "/", 1],
            generics: [["vector"], ["number"]],
            parameters: [0, 1],
        },
        {
            operation: "randomVectorCircle",
            description: "Generate a random vector",
            visibleString: ["random vector in radius", 0],
            generics: [["number"]],
            parameters: [0],
        },
        {
            operation: "normalize",
            description: "Scale vector to length 1",
            visibleString: ["normalize", 0],
            generics: [["vector"]],
            parameters: [0],
        },
        {
            operation: "getPosition",
            description: "Get position of a player or entity",
            visibleString: ["position of", 0],
            generics: [["player", "entity"]],
            parameters: [0],
        },
    ],
} as const satisfies Record<ValueType, OperationVariant[]>;

/**
 * EVERYTHING BELOW THIS LINE PRETTY MUCH NEVER NEEDS TO BE TOUCHED
 * its all just type safety stuff to allow easy extensibility
 * 
 * just update above and all the types and zod types update automatically
 */
void undefined;

export const OperationList = Object.values(OperationVariants)
    .flat()
    .map((v: OperationVariant) => v.operation);
export type OperationType = (typeof OperationList)[number];

export const ValueTypeSchema = z.enum(ValueType);
export type ValueType = typeof ValueType[number];

export const ParameterSchema = z.lazy(() => z.union([ValueSchema, ListValueSchema, VariableSchema]));

export const ValueSchema: ZodType<Value> = z.discriminatedUnion("isLiteral", [
    z.object({
        isLiteral: z.literal(false),
        type: ValueTypeSchema,
        operation: z.enum(OperationList as unknown as readonly [string, ...string[]]),
        parameters: z.array(ParameterSchema),
    }),
    z.object({
        isLiteral: z.literal(true),
        type: ValueTypeSchema,
        value: z.union([z.number(), z.string(), z.boolean()]),
    }),
]).and(z.object({ nodeType: z.literal("value") })) as ZodType<Value>;

/* export const GenericValueSchema = <T extends ValueType>(type: T) => z.lazy(() =>
    z.discriminatedUnion("isLiteral", [
        z.object({
            isLiteral: z.literal(false),
            type: z.literal(type),
            operation: z.enum(OperationList as unknown as readonly [string, ...string[]]),
            parameters: z.array(z.lazy(() => z.union([ValueSchema, VariableSchema]))),
        }),
        z.object({
            isLiteral: z.literal(true),
            type: z.literal(type),
            value: z.union([z.number(), z.string(), z.boolean()]),
        }),
    ]).and(z.object({ nodeType: z.literal("value") })),
); */

export const ListValueOperationVariants = {
    "concat": {
        operation: "concat",
        description: "Concatenate two lists together",
        visibleString: [0, "+", 1],
        generics: [[[1]], ["any"]],
        parameters: [0, 0],
    },
    "slice": {
        operation: "slice",
        description: "Get a portion of a list",
        visibleString: [0, "[", 1, ":", 2, "]"],
        generics: [[{ itemType: "any", nodeType: "list" }], ["number"]],
        parameters: [0, 1, 1],
    }
} as const satisfies Record<string, OperationVariant>;

export const ListValueOperationList = Object.keys(ListValueOperationVariants) as (keyof typeof ListValueOperationVariants)[];
export type ListValueOperationType = typeof ListValueOperationList[number];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ListValueType<T extends ListValueType | ValueType = ListValueType<any> | ValueType> = {
    itemType: T;
    nodeType: "list";
};
export const ListValueTypeSchema = z.lazy(() => z.object({
    itemType: z.union([ValueTypeSchema, ListValueTypeSchema]),
    nodeType: z.literal("list"),
})) as ZodType<ListValueType>;

export const ListValueSchema = z.lazy(() => z.discriminatedUnion("isLiteral", [
    z.object({
        isLiteral: z.literal(false),
        itemType: z.union([ValueTypeSchema, ListValueTypeSchema]),
        operation: z.enum(ListValueOperationList as unknown as readonly [string, ...string[]]),
        parameters: z.array(ParameterSchema),
    }),
    z.object({
        isLiteral: z.literal(true),
        itemType: z.union([ValueTypeSchema, ListValueTypeSchema]),
        values: z.array(ParameterSchema),
    }),
], {
    errorMap: (issue, ctx) => {
        if (issue.code === z.ZodIssueCode.invalid_union_discriminator) {
            return { message: "Invalid nodeType" };
        }
        return { message: ctx.defaultError };
    }
}).and(z.object({ nodeType: z.literal("list") }))) as ZodType<ListValue>;

export type ListValue<T extends ValueType | ListValueType = ValueType | ListValueType> = (
    {
        isLiteral: false;
        itemType: T;
        operation: ListValueOperationType;
        parameters: Parameter[];
    } |
    {
        isLiteral: true;
        itemType: T;
        values: Parameter[];
    }
) & { nodeType: "list" };

export type Variable = {
    nodeType: "variable";
    ownerNodeId: string;
    variableId: string;
    isSpawn: boolean;
    isLiteral: false;
};

export const VariableSchema = z.object({
    ownerNodeId: z.string(),
    variableId: z.string(),
    nodeType: z.literal("variable"),
    isSpawn: z.boolean(),
    isLiteral: z.literal(false),
});

export type Parameter = Value | Variable | ListValue;
export type ParameterType = ValueType | ListValueType;
export const ParameterTypeSchema = z.union([ValueTypeSchema, ListValueTypeSchema]);
