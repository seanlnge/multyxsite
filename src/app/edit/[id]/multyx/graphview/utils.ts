import type { WorkspaceNode, WorkflowNode } from "@edit/reducer/types";
import { containsWorkflowNode, findWorkflowNode } from "@edit/workflow/ast";


export const BODY_INDENT_X = 50;
export const BODY_VERTICAL_GAP = 0;

/**
 * Context block information from a workflow node
 */
export type ContextBlock = {
    name: string;
    type: string;
    nodeId: string;
};

/**
 * Gets the initiator node ID (trigger) for a given workflow node.
 * Traverses the graph backwards via then/body links to find the trigger.
 * 
 * @param nodeId - The ID of the workflow node
 * @param nodes - All workspace nodes
 * @returns The initiator node ID, or null if not found
 */
export function getInitiatorForNode(
    nodeId: string,
    nodes: Record<string, WorkspaceNode>
): string | null {
    const workflowHeads = Object.values(nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );

    const head = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
    if (!head) return null;

    // Prefer returning the trigger node id within this workflow head (if present).
    const findTrigger = (root: WorkflowNode): string | null => {
        const stack: WorkflowNode[] = [root];
        while (stack.length) {
            const cur = stack.pop()!;
            if (cur.type === "trigger") return cur.id;
            const body = Array.isArray(cur.body) ? cur.body : [];
            for (let i = body.length - 1; i >= 0; i--) stack.push(body[i]!);
        }
        return null;
    };

    return findTrigger(head) ?? head.id;
}

/**
 * Returns true if any node points to the given nodeId via then/body.
 */
export function hasIncomingConnection(
    nodeId: string,
    nodes: Record<string, WorkspaceNode>
): boolean {
    const workflowHeads = Object.values(nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );

    const head = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
    if (!head) return false;

    const loc = findWorkflowNode(head, nodeId);
    return Boolean(loc?.parent);
}
