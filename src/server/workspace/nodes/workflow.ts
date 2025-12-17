import { z, type ZodType, type ZodTypeAny, type ZodDiscriminatedUnionOption } from "zod";
import { GenericValueSchema, type Value } from "./value";

/**
 * Workflow AST node variants (the `type` discriminator).
 */
export type WorkflowNodeCategory = "events" | "conditions" | "loops" | "operations";
export const WorkflowNodeInfo = {
    trigger: {
        parameters: ["boolean"],
        visibleString: ["When", 0, "is true"],
        shortDescription: "Starts a workflow",
        hasBody: true,
        category: "events",
        bgColor: "bg-fuchsia-500",
    },
    loopFor: {
        parameters: ["number"],
        visibleString: ["Loop", 0, "times"],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopForIndex: {
        parameters: ["variable", "number"],
        visibleString: ["Loop over", 0, 1, "times"],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopWhile: {
        parameters: ["boolean"],
        visibleString: ["Loop while", 0],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    loopOverList: {
        parameters: ["variable", "list"],
        visibleString: ["Loop over", 0, "times"],
        shortDescription: "Repeats work",
        hasBody: true,
        category: "loops",
        bgColor: "bg-emerald-500",
    },
    if: {
        parameters: ["boolean"],
        visibleString: ["If", 0],
        shortDescription: "Conditional branch",
        hasBody: true,
        category: "conditions",
        bgColor: "bg-sky-500",
    },
    waitForSeconds: {
        parameters: ["number"],
        visibleString: ["Wait for", 0, "seconds"],
        shortDescription: "Waits for a number of seconds",
        hasBody: false,
        category: "events",
        bgColor: "bg-fuchsia-500",
    },
    waitForMilliseconds: {
        parameters: ["number"],
        visibleString: ["Wait for", 0, "milliseconds"],
        shortDescription: "Waits for a number of milliseconds",
        hasBody: false,
        category: "events",
        bgColor: "bg-fuchsia-500",
    },
    waitUntil: {
        parameters: ["boolean"],
        visibleString: ["Wait until", 0],
        shortDescription: "Waits until a condition is true",
        hasBody: false,
        category: "events",
        bgColor: "bg-fuchsia-500",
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

export type WorkflowNodeInfoEntry = {
    parameters: Value["type"][];
    visibleString: (string | number)[];
    shortDescription: string;
    hasBody: boolean;
    category: WorkflowNodeCategory;
    bgColor: string;
}

/**
 * Persisted stable identifier for UI editing, saving, and referencing.
 */
export type WorkflowNode = {
    id: string;
    nodeType: "workflow";
    type: WorkflowNodeType;
    parameters: Value[];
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
const WorkflowParameterSchemaMap = Object.fromEntries(Object.keys(WorkflowNodeInfo).map(type => {
    return [type, WorkflowNodeInfo[type as WorkflowNodeType].parameters.map(paramType => GenericValueSchema(paramType))];
})) as unknown as Record<WorkflowNodeType, [ZodTypeAny, ...ZodTypeAny[]]>;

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
    })) as unknown as ZodType<WorkflowNode>;
});