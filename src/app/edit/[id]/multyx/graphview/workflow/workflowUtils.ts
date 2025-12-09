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
 * Traverses the workflow graph backwards from a given node to collect all context blocks
 * from nodes that come before the current node in the execution flow.
 * 
 * @param currentNodeId - The ID of the node to start from
 * @param nodes - All workspace nodes
 * @param initiatorId - The ID of the initiator node (trigger or receiver)
 * @returns Array of context blocks from previous nodes
 */
export function getPreviousContextBlocks(
    currentNodeId: string,
    nodes: Record<string, WorkspaceNode>,
    initiatorId: string
): ContextBlock[] {
    const contextBlocks: ContextBlock[] = [];
    const visited = new Set<string>();
    
    // Helper function to extract context from a node
    const extractContext = (node: WorkspaceNode): ContextBlock[] => {
        const contexts: ContextBlock[] = [];
        if ("context" in node.node && node.node.context?.name && node.node.context?.type) {
            contexts.push({
                name: node.node.context.name,
                type: node.node.context.type,
                nodeId: node.nodeId
            });
        }
        if ("clientContext" in node.node && node.node.clientContext?.name && node.node.clientContext?.type) {
            contexts.push({
                name: node.node.clientContext.name,
                type: node.node.clientContext.type,
                nodeId: node.nodeId
            });
        }
        return contexts;
    };
    
    // Helper function to find nodes that point to the target node
    const findPredecessors = (targetNodeId: string): string[] => {
        const predecessors: string[] = [];
        
        Object.values(nodes).forEach(node => {
            const nodeData = node.node;
            
            // Check 'then' field (can be string or array)
            if ("then" in nodeData && nodeData.then === targetNodeId) {
                predecessors.push(node.nodeId);
            }
            if ("then" in nodeData && Array.isArray(nodeData.then) && nodeData.then.includes(targetNodeId)) {
                predecessors.push(node.nodeId);
            }
            
            // Check 'cases' array (for race, switch, random nodes)
            if ("cases" in nodeData && Array.isArray(nodeData.cases) && nodeData.cases.includes(targetNodeId)) {
                predecessors.push(node.nodeId);
            }
            
            // Check parent references (for case nodes)
            if ("parentRaceId" in nodeData && nodeData.parentRaceId === targetNodeId || "parentSwitchId" in nodeData && nodeData.parentSwitchId === targetNodeId) {
                predecessors.push(node.nodeId);
            }
        });
        
        return predecessors;
    };
    
    // BFS traversal backwards from current node
    const queue: string[] = [currentNodeId];
    visited.add(currentNodeId);
    
    while (queue.length > 0) {
        const nodeId = queue.shift()!;
        const predecessors = findPredecessors(nodeId);
        
        for (const predId of predecessors) {
            if (visited.has(predId)) continue;
            visited.add(predId);
            
            const predNode = nodes[predId];
            if (!predNode) continue;
            
            // Add context block if this node has one
            const context = extractContext(predNode);
            if (context.length) {
                // Add at the beginning to maintain order (earlier nodes first)
                contextBlocks.unshift(...context);
            }
            
            // Continue traversing backwards (unless we've reached the initiator)
            if (predId !== initiatorId) {
                queue.push(predId);
            }
        }
    }
    
    // Also check if the initiator itself has a context block
    const initiatorNode = nodes[initiatorId];
    if (initiatorNode && !visited.has(initiatorId)) {
        const context = extractContext(initiatorNode);
        if (context.length) {
            contextBlocks.unshift(...context);
        }
    }
    
    return contextBlocks;
}

/**
 * Gets the initiator node ID for a given workflow node.
 * Searches for a trigger or receiver node that contains this node in its workflowNodes array.
 * 
 * @param nodeId - The ID of the workflow node
 * @param nodes - All workspace nodes
 * @returns The initiator node ID, or null if not found
 */
export function getInitiatorForNode(
    nodeId: string,
    nodes: Record<string, WorkspaceNode>
): string | null {
    for (const node of Object.values(nodes)) {
        if (isNodeType(node, "trigger") || isNodeType(node, "receiver")) {
            const workflowNodes = node.node.workflowNodes;
            if (workflowNodes.includes(nodeId)) {
                return node.nodeId;
            }
        }
    }
    return null;
}

/**
 * Returns true if any node points to the given nodeId via then/body/cases.
 */
export function hasIncomingConnection(
    nodeId: string,
    nodes: Record<string, WorkspaceNode>
): boolean {
    for (const node of Object.values(nodes)) {
        const data = node.node as any;
        if (typeof data?.then === "string" && data.then === nodeId) return true;
        if (Array.isArray(data?.then) && data.then.includes(nodeId)) return true;
        if (Array.isArray(data?.cases) && data.cases.includes(nodeId)) return true;
        if (typeof data?.body === "string" && data.body === nodeId) return true;
    }
    return false;
}

