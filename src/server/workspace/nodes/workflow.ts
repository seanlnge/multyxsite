import { z, type ZodType, type ZodTypeAny, type ZodDiscriminatedUnionOption } from "zod";
import { ValueSchema, ValueType, ValueTypeSchema, VariableSchema, ListValueSchema, ListValueTypeSchema, type ParameterType, type Parameter, type ListValueType, ParameterSchema } from "./value";

export type WorkflowNodeVariants = [
    {
        type: "with";
        parameterIndex: number;
    }
];

export type WorkflowNodeInfoEntry = {
    parameters: {
        // the index of the generic type parameter to use
        generic: number;
        // whether the parameter must be a variable
        isVariable?: true;
        // whether the variable spawns from this node
        isSpawn?: true;
    }[];

    // the list of allowed types for the node's parameters
    generics: (ParameterType | number[])[][];

    // the string to display in the UI for the node, if number, it is the index of the parameter
    visibleString: (string | number)[];

    shortDescription: string;
    hasBody: boolean;
    category: string;
    bgColor: string;

    // the variant of the node to use, if undefined, utilize basic variant
    variant?: WorkflowNodeVariants[number];
}

/* Workflow node variants */
export const WorkflowNodeInfo = {
    trigger: {
        generics: [["boolean"]],
        parameters: [{ generic: 0 }],
        visibleString: ["When", 0, "is true"],
        shortDescription: "Starts a workflow",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },

    playerJoin: {
        generics: [["player"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true }],
        visibleString: ["When", 0, "joins"],
        shortDescription: "Starts a workflow when a player joins",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    playerLeave: {
        generics: [["player"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true }],
        visibleString: ["When", 0, "leaves"],
        shortDescription: "Starts a workflow when a player leaves",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },

    playerClicks: {
        generics: [["player"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true }],
        visibleString: ["When", 0, "clicks"],
        shortDescription: "Starts a workflow when a player clicks",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },
    playerRightClicks: {
        generics: [["player"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true }],
        visibleString: ["When", 0, "right clicks"],
        shortDescription: "Starts a workflow when a player clicks",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },

    playerMouseMove: {
        generics: [["player"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true }],
        visibleString: ["When", 0, "moves mouse"],
        shortDescription: "Starts a workflow when a player moves mouse",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },

    playerKeyPress: {
        generics: [["player"], ["string"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true }, { generic: 1 }],
        visibleString: ["When", 0, "presses key", 1],
        shortDescription: "Starts a workflow when a player presses a key",
        hasBody: true,
        category: "events",
        bgColor: "bg-purple-500",
    },

    loopFor: {
        generics: [["number"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Loop", 0, "times"],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopForIndex: {
        generics: [["number"]],
        parameters: [
            { generic: 0, isVariable: true, isSpawn: true },
            { generic: 0 },
            { generic: 0 }
        ],
        visibleString: ["Loop", 0, "over range", 1, "to", 2],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopWhile: {
        generics: [["boolean"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Loop while", 0],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopOverList: {
        generics: [["any"], [[0]]],
        parameters: [
            { generic: 0, isVariable: true, isSpawn: true },
            { generic: 1 },
        ],
        visibleString: ["Loop over each", 0, "in", 1],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    if: {
        generics: [["boolean"]],
        parameters: [{ generic: 0 }],
        visibleString: ["If", 0],
        shortDescription: "Conditional branch",
        hasBody: true,
        category: "conditions",
        bgColor: "bg-purple-500",
    },
    waitForSeconds: {
        generics: [["number"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Wait for", 0, "seconds"],
        shortDescription: "Waits for a number of seconds",
        hasBody: false,
        category: "events",
        bgColor: "bg-fuchsia-500",
    },
    waitForMilliseconds: {
        generics: [["number"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Wait for", 0, "milliseconds"],
        shortDescription: "Waits for a number of milliseconds",
        hasBody: false,
        category: "events",
        bgColor: "bg-fuchsia-500",
    },
    waitUntil: {
        generics: [["boolean"]],
        parameters: [{ generic: 0 }],
        visibleString: ["Wait until", 0],
        shortDescription: "Waits until a condition is true",
        hasBody: false,
        category: "events",
        bgColor: "bg-fuchsia-500",
    },

    describe: {
        generics: [["function"]],
        parameters: [{ generic: 0, isSpawn: true, isVariable: true }],
        visibleString: ["Describe", 0],
        shortDescription: "Describes a function",
        hasBody: true,
        category: "functions",
        bgColor: "bg-violet-500",
    },
    implement: {
        generics: [["function"]],
        parameters: [{ generic: 0 }, { generic: 0, isVariable: true, isSpawn: true }],
        visibleString: ["Implement", 0, "as", 1],
        shortDescription: "Implements a function",
        hasBody: true,
        category: "functions",
        bgColor: "bg-violet-500",
        variant: {
            type: "with",
            parameterIndex: 0,
        },
    },

    create: {
        generics: [["template"], ["template"]],
        parameters: [{ generic: 0, isVariable: true, isSpawn: true }, { generic: 1 }],
        visibleString: ["Create", 0, "from", 1],
        shortDescription: "Creates an object from a template",
        hasBody: false,
        category: "templates",
        bgColor: "bg-violet-500",
        variant: {
            type: "with",
            parameterIndex: 0,
        },
    },

    set: {
        generics: [["any"]],
        parameters: [{ generic: 0, isVariable: true }, { generic: 0 }],
        visibleString: ["Set", 0, "to", 1],
        shortDescription: "Sets a variable to a value",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400"
    },
    addTo: {
        generics: [["number"]],
        parameters: [{ generic: 0 }, { generic: 0, isVariable: true }],
        visibleString: ["Add", 0, "to", 1],
        shortDescription: "Adds a number to a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    subtractFrom: {
        generics: [["number"]],
        parameters: [{ generic: 0 }, { generic: 0, isVariable: true }],
        visibleString: ["Subtract", 0, "from", 1],
        shortDescription: "Subtracts a number from a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    multiplyBy: {
        generics: [["number"]],
        parameters: [{ generic: 0 }, { generic: 0, isVariable: true }],
        visibleString: ["Multiply", 0, "by", 1],
        shortDescription: "Multiplies a number by a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    divideBy: {
        generics: [["number"]],
        parameters: [{ generic: 0 }, { generic: 0, isVariable: true }],
        visibleString: ["Divide", 0, "by", 1],
        shortDescription: "Divides a number by a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },
    setRemainder: {
        generics: [["number"]],
        parameters: [{ generic: 0 }, { generic: 0, isVariable: true }],
        visibleString: ["Set", 0, "to its remainder when divided by", 1],
        shortDescription: "Sets the remainder of a number divided by a variable",
        hasBody: false,
        category: "variables",
        bgColor: "bg-rose-400",
    },

    cameraFollow: {
        generics: [["player"], ["template"]],
        parameters: [{ generic: 0 }, { generic: 1, isVariable: true }],
        visibleString: ["Move", 0, "camera with", 1],
        shortDescription: "Makes the camera follow a player or template",
        hasBody: false,
        category: "camera",
        bgColor: "bg-sky-500",
    },
    cameraLookAt: {
        generics: [["player"], ["template"]],
        parameters: [{ generic: 0 }, { generic: 1, isVariable: true }],
        visibleString: ["Look at", 0, "with", 1],
        shortDescription: "Makes the camera look at a player or template",
        hasBody: false,
        category: "camera",
        bgColor: "bg-sky-500",
    },
    cameraZoom: {
        generics: [["number"], ["player"]],
        parameters: [{ generic: 0 }, { generic: 1, isVariable: true }],
        visibleString: ["Zoom in by", 0, "for", 1],
        shortDescription: "Zooms the camera for player",
        hasBody: false,
        category: "camera",
        bgColor: "bg-sky-500",
    },
    cameraSetPosition: {
        generics: [["number"], ["number"], ["player"]],
        parameters: [{ generic: 0 }, { generic: 1 }, { generic: 2, isVariable: true }],
        visibleString: ["Set camera position to (", 0, ", ", 1, ") for", 2],
        shortDescription: "Sets the camera position for player",
        hasBody: false,
        category: "camera",
        bgColor: "bg-sky-500",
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

/**
 * Persisted stable identifier for UI editing, saving, and referencing.
 */
export type WorkflowNode = {
    id: string;
    nodeType: "workflow";
    type: WorkflowNodeType;
    variables: Record<string, {
        name: string;
        type: ValueType | ListValueType;
    }>;
    parameters: Parameter[];
    body: WorkflowNode[];
    schema?: Record<string, {
        name: string;
        type: ParameterType;
        isInput?: boolean;
        mustBeVariable?: boolean;
    }>;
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
        if("isVariable" in paramType) return VariableSchema;
        const a = WorkflowNodeInfo[type as WorkflowNodeType].generics[paramType.generic]!;
        return typeof a[0] == "object" ? ListValueSchema : ValueSchema;
    })]
)) as unknown as Record<WorkflowNodeType, [ZodTypeAny, ...ZodTypeAny[]]>;

export const WorkflowNodeSchema: ZodType<WorkflowNode> = z.lazy((): ZodType<WorkflowNode> => {
    return z.discriminatedUnion(
        "type",
        // `z.discriminatedUnion` expects a tuple of options; this is runtime-safe but TS can't infer it from `.map()`.
        Object.keys(WorkflowNodeInfo).map(type => {
            const nodeInfo = WorkflowNodeInfo[type as WorkflowNodeType] as WorkflowNodeInfoEntry;
            const baseTuple = z.tuple(WorkflowParameterSchemaMap[type as WorkflowNodeType]);
            const hasWithVariant = nodeInfo.variant?.type === "with";

            return z.object({
                type: z.literal(type),
                // Use .rest(ParameterSchema) to allow extra parameters added by the "with" variant
                parameters: hasWithVariant ? baseTuple.rest(ParameterSchema) : baseTuple,
            });
        }) as unknown as [ZodDiscriminatedUnionOption<"type">, ...ZodDiscriminatedUnionOption<"type">[]],
    ).and(z.object({
        id: z.string(),
        body: z.array(z.lazy(() => WorkflowNodeSchema)).default([]),
        nodeType: z.literal("workflow"),
        variables: z.record(z.string(), z.object({
            name: z.string(),
            type: z.union([ValueTypeSchema, ListValueTypeSchema]),
        })),
        schema: z.record(z.string(), z.object({
            name: z.string(),
            type: z.union([ValueTypeSchema, ListValueTypeSchema]),
            isInput: z.boolean().optional(),
            mustBeVariable: z.boolean().optional(),
        })).optional(),
    })) as unknown as ZodType<WorkflowNode>;
});