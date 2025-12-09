import { z } from "zod";
import { BasisNodeSchemaUnion, BasisNodeTypes } from "./nodes/basis";
import { DisplayNodeSchemaUnion, DisplayNodeTypes } from "./nodes/display";
import { WorkflowNodeSchemaUnion, WorkflowNodeTypes } from "./nodes/workflow";


// Helper functions for node type classification
export * from "./nodes/basis";
export * from "./nodes/display";
export * from "./nodes/workflow";

export const WorkspaceNodeSchema = z.union([
    BasisNodeSchemaUnion,
    DisplayNodeSchemaUnion,
    WorkflowNodeSchemaUnion,
]).and(z.object({
    nodeId: z.string(),
    nodeName: z.string(),
    createdAt: z.any(),
    updatedAt: z.any(),
    workspaceId: z.number(),
}));

export const WorkspaceWorkflowGroupSchema = z.object({
    id: z.string(),
    label: z.string(),
    headIds: z.array(z.string()),
    headPositions: z
        .record(z.string(), z.object({ x: z.number(), y: z.number() }))
        .default({}),
});

export type WorkspaceWorkflowGroup = z.infer<typeof WorkspaceWorkflowGroupSchema>;
export type WorkspaceNode<T extends WorkspaceNodeType = WorkspaceNodeType> = Extract<z.infer<typeof WorkspaceNodeSchema>, { nodeType: T }>;
export type WorkspaceNodeType = z.infer<typeof WorkspaceNodeSchema>["nodeType"];
export const WorkspaceNodeTypeList = [...BasisNodeTypes, ...DisplayNodeTypes, ...WorkflowNodeTypes] as const;