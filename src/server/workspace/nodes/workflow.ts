import { z } from "zod";
import { WorkspaceCodeSchema } from "../code";
import { ParameterValueSchema } from "./parameters/value";
import { ParameterNodeSchema } from "./parameter";


/**
 * ARE YOU CREATING A NEW WORKFLOW NODE?
 * 
 * 
 * To create a new workflow node, craete the node's schema, then add the exported type
 * along with including the nodeType -> schema mapping in the WorkflowNodeSchemaUnion export.
 */

// Zod schemas for workspace types
export const WorkspaceTriggerSchema = z.object({
    condition: ParameterValueSchema,
    then: z.string().optional()
});

// New workflow node schemas
export const WorkspaceLoopSchema = z.object({
    iterateCount: ParameterValueSchema,
    body: z.string().optional(), // node id for loop body
    then: z.string().optional(), // optional node after loop completes
});

export const WorkspaceIfSchema = z.object({
    expression: ParameterValueSchema,
    body: z.string().optional(), // node id for if body
    then: z.string().optional(), // then path after body
});

export const WorkspaceScriptSchema = z.object({
    code: WorkspaceCodeSchema,
    then: z.string().nullish()
});

export const WorkspaceActionSchema = z.object({
    action: z.object({
        basisType: z.enum(["team", "object", "client"]),
        basisNode: z.string(),
        actionType: z.string(),
        arguments: z.array(ParameterNodeSchema),
    }),
    then: z.string().optional()
});

export type WorkspaceTrigger = z.infer<typeof WorkspaceTriggerSchema>;
export type WorkspaceCode = z.infer<typeof WorkspaceCodeSchema>;
export type WorkspaceLoop = z.infer<typeof WorkspaceLoopSchema>;
export type WorkspaceIf = z.infer<typeof WorkspaceIfSchema>;
export type WorkspaceScript = z.infer<typeof WorkspaceScriptSchema>;
export type WorkspaceAction = z.infer<typeof WorkspaceActionSchema>;


export const WorkflowNodeSchemaUnion = z.discriminatedUnion("nodeType", [
    z.object({ nodeType: z.literal("trigger"), node: WorkspaceTriggerSchema }),
    z.object({ nodeType: z.literal("loop"), node: WorkspaceLoopSchema }),
    z.object({ nodeType: z.literal("if"), node: WorkspaceIfSchema }),
    z.object({ nodeType: z.literal("script"), node: WorkspaceScriptSchema }),
    z.object({ nodeType: z.literal("action"), node: WorkspaceActionSchema }),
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