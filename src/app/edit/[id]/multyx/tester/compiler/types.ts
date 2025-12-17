import type { WorkspaceNode, WorkspaceNodeType, WorkflowNode } from "~/app/edit/[id]/multyx/reducer/types";

/**
 * Tester/compiler types are currently stubbed during the workflow AST migration.
 * Keep these types minimal so the project compiles.
 */
export type WorkflowTab = {
  initiatorNode: WorkspaceNode<"workflow">;
  nodes: Map<string, WorkflowNode>;
};

export type DisplayTab = never;

export const isNodeType = <T extends WorkspaceNodeType>(node: WorkspaceNode, nodeType: T): node is WorkspaceNode<T> => {
  return node.nodeType === nodeType;
};