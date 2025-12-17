import { z, type ZodType, type ZodTypeAny, type ZodDiscriminatedUnionOption } from "zod";
import { GenericValueSchema, type Value } from "./value";
import { Workflow } from "lucide-react";

/**
 * Workflow AST node variants (the `type` discriminator).
 */
export const WorkflowNodeList = ["trigger", "loop", "if"] as const;

export const WorkflowParameterMap = {
    trigger: ["boolean"],
    loop: ["number"],
    if: ["boolean"]
} as const satisfies Record<WorkflowNodeType, Value["type"][]>;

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
 * EVERYTHING BELOW THIS LINE PRETTY MUCH NEVER NEEDS TO BE TOUCHED
 * its all just type safety stuff to allow easy extensibility
 * 
 * just update above and all the types and zod types update automatically
 */


export type WorkflowNodeType = typeof WorkflowNodeList[number];
export type WorkflowTypeParameterMapType = typeof WorkflowParameterMap;

/**
 * Type guard function that checks if a string is a valid WorkflowNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid WorkflowNodeType
 */
export function isWorkflowNodeType(value: string): value is WorkflowNodeType {
    return WorkflowNodeList.includes(value as WorkflowNodeType);
}

// Turn the above into a map between node type and parameter list zod schema
const WorkflowParameterSchemaMap = Object.fromEntries(WorkflowNodeList.map(type => {
    return [type, WorkflowParameterMap[type].map(paramType => GenericValueSchema(paramType))];
})) as unknown as Record<WorkflowNodeType, [ZodTypeAny, ...ZodTypeAny[]]>;

export const WorkflowNodeSchema: ZodType<WorkflowNode> = z.lazy((): ZodType<WorkflowNode> => {
    return z.discriminatedUnion(
        "type",
        // `z.discriminatedUnion` expects a tuple of options; this is runtime-safe but TS can't infer it from `.map()`.
        WorkflowNodeList.map(type => z.object({
            type: z.literal(type),
            parameters: z.tuple(WorkflowParameterSchemaMap[type]),
        })) as unknown as [ZodDiscriminatedUnionOption<"type">, ...ZodDiscriminatedUnionOption<"type">[]],
    ).and(z.object({
        id: z.string(),
        body: z.array(z.lazy(() => WorkflowNodeSchema)).default([]),
        nodeType: z.literal("workflow"),
    })) as unknown as ZodType<WorkflowNode>;
});