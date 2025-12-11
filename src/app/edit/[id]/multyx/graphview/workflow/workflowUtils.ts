import type { WorkspaceNode } from "../../reducer/types";
import { isNodeType } from "../../utils";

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
    const visited = new Set<string>();
    const queue: string[] = [nodeId];
    
    while (queue.length > 0) {
        const currentId = queue.shift()!;
        if (visited.has(currentId)) continue;
        visited.add(currentId);
        
        const node = nodes[currentId];
        if (!node) continue;
        
        // If we found a trigger, return it
        if (isNodeType(node, "trigger")) {
            return currentId;
        }
        
        // Find predecessors - nodes that point to this one via then or body
        for (const candidateNode of Object.values(nodes)) {
            const data = candidateNode.node as { then?: string; body?: string };
            if (data.then === currentId || data.body === currentId) {
                if (!visited.has(candidateNode.nodeId)) {
                    queue.push(candidateNode.nodeId);
                }
            }
        }
    }
    
    return null;
}

/**
 * Traverses the workflow graph backwards from a given node to collect all context blocks
 * from nodes that come before the current node in the execution flow.
 * 
 * Note: In the simplified model, context blocks are primarily from triggers.
 * 
 * @param currentNodeId - The ID of the node to start from
 * @param nodes - All workspace nodes
 * @param initiatorId - The ID of the initiator node (trigger)
 * @returns Array of context blocks from previous nodes
 */
export function getPreviousContextBlocks(
    currentNodeId: string,
    nodes: Record<string, WorkspaceNode>,
    initiatorId: string
): ContextBlock[] {
    // In the simplified model, we don't have context blocks on workflow nodes
    // This function is kept for compatibility but returns an empty array
    return [];
}

/**
 * Returns true if any node points to the given nodeId via then/body.
 */
export function hasIncomingConnection(
    nodeId: string,
    nodes: Record<string, WorkspaceNode>
): boolean {
    for (const node of Object.values(nodes)) {
        const data = node.node as { then?: string; body?: string };
        if (typeof data?.then === "string" && data.then === nodeId) return true;
        if (typeof data?.body === "string" && data.body === nodeId) return true;
    }
    return false;
}
