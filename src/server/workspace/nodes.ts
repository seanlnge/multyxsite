import { z } from "zod";
import { BasisNodeSchemaUnion, BasisNodeTypes } from "./nodes/basis";
import { DisplayNodeSchemaUnion, DisplayNodeTypes } from "./nodes/display";
import { WorkflowNodeSchemaUnion, WorkflowNodeTypes } from "./nodes/workflow";

import type { WorkspaceFunction } from "./nodes/basis";
import type { WorkspaceState } from "./nodes/basis";
import type { WorkspaceScript } from "./nodes/workflow";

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

export type WorkspaceNode = z.infer<typeof WorkspaceNodeSchema>;
export const WorkspaceNodeTypes = [...BasisNodeTypes, ...DisplayNodeTypes, ...WorkflowNodeTypes] as const;
export type WorkspaceNodeType = z.infer<typeof WorkspaceNodeSchema>["nodeType"];

export function GetAllCodes(node: WorkspaceNode): string[] {
    if(node.nodeType == "function" && "code" in node.node) {
        const functionNode = node.node as WorkspaceFunction;
        return [functionNode.code.uuid];
    } else if(node.nodeType == "state" && "code" in node.node) {
        const stateNode = node.node as WorkspaceState;
        return [stateNode.code.uuid];
    } else if(node.nodeType == "script" && "code" in node.node) {
        const scriptNode = node.node as WorkspaceScript;
        return [scriptNode.code.uuid];
    }

    return [];
}