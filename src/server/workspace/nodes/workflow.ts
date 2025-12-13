import { z } from "zod";
import { CodeSchema } from "../code";
import { GenericValueSchema, ValueSchema } from "./value";


/**
 * ARE YOU CREATING A NEW WORKFLOW NODE?
 * 
 * 
 * To create a new workflow node, craete the node's schema, then add the exported type
 * along with including the nodeType -> schema mapping in the WorkflowNodeSchemaUnion export.
 */

// Zod schemas for Workflow types
export const WorkflowTriggerSchema = z.object({
    condition: GenericValueSchema("boolean"),
    then: z.string().optional()
});

// New workflow node schemas
export const WorkflowLoopSchema = z.object({
    iterateCount: GenericValueSchema("number"),
    body: z.string().optional(), // node id for loop body
    then: z.string().optional(), // optional node after loop completes
});

export const WorkflowIfSchema = z.object({
    expression: GenericValueSchema("boolean"),
    body: z.string().optional(), // node id for if body
    then: z.string().optional(), // then path after body
});

export const WorkflowScriptSchema = z.object({
    code: CodeSchema,
    then: z.string().nullish()
});

export const WorkflowActionSchema = z.object({
    action: z.object({
        basisType: z.enum(["team", "object", "client"]),
        basisNode: z.string(),
        actionType: z.string(),
        arguments: z.array(ValueSchema),
    }),
    then: z.string().optional()
});

export type WorkflowTrigger = z.infer<typeof WorkflowTriggerSchema>;
export type Code = z.infer<typeof CodeSchema>;
export type WorkflowLoop = z.infer<typeof WorkflowLoopSchema>;
export type WorkflowIf = z.infer<typeof WorkflowIfSchema>;
export type WorkflowScript = z.infer<typeof WorkflowScriptSchema>;
export type WorkflowAction = z.infer<typeof WorkflowActionSchema>;


export const WorkflowNodeSchemaUnion = z.discriminatedUnion("nodeType", [
    z.object({ nodeType: z.literal("trigger"), node: WorkflowTriggerSchema }),
    z.object({ nodeType: z.literal("loop"), node: WorkflowLoopSchema }),
    z.object({ nodeType: z.literal("if"), node: WorkflowIfSchema }),
    z.object({ nodeType: z.literal("script"), node: WorkflowScriptSchema }),
    z.object({ nodeType: z.literal("action"), node: WorkflowActionSchema }),
]);

export const WorkflowNodeTypes = ["trigger", "loop", "if", "script", "action"] as const;
export type WorkflowNodeType = z.infer<typeof WorkflowNodeSchemaUnion>["nodeType"];

/**
 * Type guard function that checks if a string is a valid WorkflowNodeType.
 * @param value - The string to check
 * @returns Type predicate indicating if the value is a valid WorkflowNodeType
 */
export function isWorkflowNodeType(value: string): value is WorkflowNodeType {
    return WorkflowNodeTypes.includes(value as WorkflowNodeType);
}