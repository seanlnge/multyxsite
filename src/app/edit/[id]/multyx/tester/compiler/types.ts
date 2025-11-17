import { WorkspaceNode, WorkspaceNodeType, WorkflowNodeType, DisplayNodeType } from '~/app/edit/[id]/multyx/reducer/types';

export type WorkflowTab = {
    initiatorNode: WorkspaceNode<"trigger" | "receiver">;
    nodes: Map<string, WorkspaceNode<WorkflowNodeType>>;
}
export type DisplayTab = {
    mainNode: WorkspaceNode<"display">;
    nodes: Map<string, WorkspaceNode<DisplayNodeType>>;
}

export const isNodeType = <T extends WorkspaceNodeType>(node: WorkspaceNode, nodeType: T): node is WorkspaceNode<T> => {
    return node.nodeType === nodeType;
}