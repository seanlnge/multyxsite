import { z, type ZodType, type ZodTypeAny, type ZodDiscriminatedUnionOption } from "zod";
import { GenericValueSchema, GenericVariableSchema, ValueSchema, ValueType, type Value, type Variable } from "./value";

/**
 * Workflow AST node variants (the `type` discriminator).
 */

export const WorkflowNodeInfo = {
    trigger: {
        parameters: [{ type: "boolean" }],
        visibleString: ["When", 0, "is true"],
        shortDescription: "Starts a workflow",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    loopFor: {
        parameters: [{ type: "number" }],
        visibleString: ["Loop", 0, "times"],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopForIndex: {
        parameters: [
            { type: "number", isVariable: true, isSpawn: true },
            { type: "number" },
            { type: "number" }
        ],
        visibleString: ["Loop", 0, "over range", 1, "to", 2],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopWhile: {
        parameters: [{ type: "boolean" }],
        visibleString: ["Loop while", 0],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopOverList: {
        parameters: [
            { type: "any", isVariable: true, isSpawn: true },
            { type: "list" },
        ],
        visibleString: ["Loop over each", 0, "in", 1],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    if: {
        parameters: [{ type: "boolean" }],
        visibleString: ["If", 0],
        shortDescription: "Conditional branch",
        hasBody: true,
        category: "conditions",
        bgColor: "bg-purple-500",
    },
    waitForSeconds: {
        parameters: [{ type: "number" }],
        visibleString: ["Wait for", 0, "seconds"],
        shortDescription: "Waits for a number of seconds",
        hasBody: false,
        category: "events",
        bgColor: "bg-fuchsia-500",
    },
    waitForMilliseconds: {
        parameters: [{ type: "number" }],
        visibleString: ["Wait for", 0, "milliseconds"],
        shortDescription: "Waits for a number of milliseconds",
        hasBody: false,
        category: "events",
        bgColor: "bg-fuchsia-500",
    },
    waitUntil: {
        parameters: [{ type: "boolean" }],
        visibleString: ["Wait until", 0],
        shortDescription: "Waits until a condition is true",
        hasBody: false,
        category: "events",
        bgColor: "bg-fuchsia-500",
    },

    describe: {
        parameters: [{ type: "function", isSpawn: true, isVariable: true }],
        visibleString: ["Describe", 0],
        shortDescription: "Describes a function",
        hasBody: true,
        category: "functions",
        bgColor: "bg-violet-500",
    },
    require: {
        parameters: [{ type: "any", isVariable: true, isSpawn: true }],
        visibleString: ["Require", 0],
        shortDescription: "Requires a function",
        hasBody: false,
        category: "functions",
        bgColor: "bg-violet-500",
    },
    implement: {
        parameters: [{ type: "function" }],
        visibleString: ["Implement", 0],
        shortDescription: "Implements a function",
        hasBody: true,
        category: "functions",
        bgColor: "bg-violet-500",
        componentInfo: {
            type: "with",
            parameterIndex: 0,
        },
    },

    create: {
        parameters: [{ type: "object" }],
        visibleString: ["Create", 0],
        shortDescription: "Creates an object",
        hasBody: false,
        category: "objects",
        bgColor: "bg-violet-500",
        componentInfo: {
            type: "with",
            parameterIndex: 0,
        },
    },

    set: {
        generics: [{ type: "any", index: 0 }],
        parameters: [{ type: 0, isVariable: true }, { type: 0 }],
        visibleString: ["Set", 0, "to", 1],
        shortDescription: "Sets a variable to a value",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400"
    },
    addTo: {
        parameters: [{ type: "number" }, { type: "number", isVariable: true }],
        visibleString: ["Add", 0, "to", 1],
        shortDescription: "Adds a number to a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    subtractFrom: {
        parameters: [{ type: "number" }, { type: "number", isVariable: true }],
        visibleString: ["Subtract", 0, "from", 1],
        shortDescription: "Subtracts a number from a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    multiplyBy: {
        parameters: [{ type: "number" }, { type: "number", isVariable: true }],
        visibleString: ["Multiply", 0, "by", 1],
        shortDescription: "Multiplies a number by a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    divideBy: {
        parameters: [{ type: "number" }, { type: "number", isVariable: true }],
        visibleString: ["Divide", 0, "by", 1],
        shortDescription: "Divides a number by a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    setRemainder: {
        parameters: [{ type: "number" }, { type: "number", isVariable: true }],
        visibleString: ["Set", 0, "to its remainder when divided by", 1],
        shortDescription: "Sets the remainder of a number divided by a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
} as const satisfies Record<string, WorkflowNodeInfoEntry>;

/**
 * EVERYTHING BELOW THIS LINE PRETTY MUCH NEVER NEEDS TO BE TOUCHED
 * its all just type safety stuff to allow easy extensibility
 * 
 * just update above and all the types and zod types update automatically
 */
void undefined;

export type WorkflowNodeType = keyof typeof WorkflowNodeInfo;
export type WorkflowNodeInfoType = typeof WorkflowNodeInfo;
export const WorkflowNodeList = Object.keys(WorkflowNodeInfo) as WorkflowNodeType[];

export type WorkflowNodeCategory = typeof WorkflowNodeInfo[keyof typeof WorkflowNodeInfo]["category"];
export const WorkflowNodeCategoryList = Array.from(
    Object.keys(WorkflowNodeInfo).reduce(
        (acc, key) => acc.add(WorkflowNodeInfo[key as WorkflowNodeType].category),
        new Set<WorkflowNodeCategory>()
    )
);

export type WorkflowNodeParameterType = {
    type: Value["type"];
    isVariable?: true;
    isSpawn?: true;
};
export type WorkflowNodeInfoEntry = ({
    parameters: WorkflowNodeParameterType[];
} | {
    parameters: (WorkflowNodeParameterType | { type: Value["type"] | number, isVariable?: true, isSpawn?: true })[];
    generics: { type: Value["type"]; index: number }[];
}) & {
    visibleString: (string | number)[];
    shortDescription: string;
    hasBody: boolean;
    category: string;
    bgColor: string;
    componentInfo?: {
        type: "with";
        parameterIndex: number;
    };
}

/**
 * Persisted stable identifier for UI editing, saving, and referencing.
 */
export type WorkflowNode = {
    id: string;
    nodeType: "workflow";
    type: WorkflowNodeType;
    variables: Record<string, {
        name: string;
        type: Value["type"];
    }>;
    parameters: (Value | Variable)[];
    body: WorkflowNode[];
};

/**
 * Type guard function that checks if a string is a valid WorkflowNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid WorkflowNodeType
 */
export function isWorkflowNodeType(value: string): value is WorkflowNodeType {
    return Object.keys(WorkflowNodeInfo).includes(value as WorkflowNodeType);
}

// Turn the above into a map between node type and parameter list zod schema
const WorkflowParameterSchemaMap = Object.fromEntries(Object.keys(WorkflowNodeInfo).map(type =>
    [type, WorkflowNodeInfo[type as WorkflowNodeType].parameters.map(paramType => {
        if("isVariable" in paramType) return GenericVariableSchema("isSpawn" in paramType);
        return typeof paramType.type == "string" ? GenericValueSchema(paramType.type) : ValueSchema;
    })]
)) as unknown as Record<WorkflowNodeType, [ZodTypeAny, ...ZodTypeAny[]]>;

export const WorkflowNodeSchema: ZodType<WorkflowNode> = z.lazy((): ZodType<WorkflowNode> => {
    return z.discriminatedUnion(
        "type",
        // `z.discriminatedUnion` expects a tuple of options; this is runtime-safe but TS can't infer it from `.map()`.
        Object.keys(WorkflowNodeInfo).map(type => z.object({
            type: z.literal(type),
            parameters: z.tuple(WorkflowParameterSchemaMap[type as WorkflowNodeType]),
        })) as unknown as [ZodDiscriminatedUnionOption<"type">, ...ZodDiscriminatedUnionOption<"type">[]],
    ).and(z.object({
        id: z.string(),
        body: z.array(z.lazy(() => WorkflowNodeSchema)).default([]),
        nodeType: z.literal("workflow"),
        variables: z.record(z.string(), z.object({
            name: z.string(),
            type: z.enum(ValueType),
        })),
    })) as unknown as ZodType<WorkflowNode>;
});