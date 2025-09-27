import type { WorkspaceCode, WorkspaceNode } from "../../reducer/types";
import type { Edge, EdgeTypes } from "@xyflow/react";
import { MarkerType } from "@xyflow/react";
import FloatingEdge from "./floatingedge";

export const edgeTypes: EdgeTypes = {
    floating: FloatingEdge as EdgeTypes["floating"],
};

// Function to extract all edges from trigger conditions and code references
export const extractEdgesFromWorkflow = (nodes: WorkspaceNode[], codes: Record<string, WorkspaceCode>): Edge[] => {
    const edges: Edge[] = [];
    const edgeIds: Set<string> = new Set<string>();

    const createEdge = (source: string, target: string, type: "solid" | "dashed" = "solid") => {
        const edgeId = `${source}-${type == 'dashed' ? 'reference-' : ''}${target}`;
        if(edgeIds.has(edgeId)) return;
        edgeIds.add(edgeId);

        edges.push({
            id: edgeId,
            source: source,
            sourceHandle: 'source',
            target: target,
            targetHandle: 'target',
            type: 'floating',
            markerEnd: { type: MarkerType.ArrowClosed },
            style: type == 'solid' ? undefined : { strokeDasharray: '7,3' } // Dashed line
        });

        return edgeId;
    }
    
    // Iterate through all nodes to find triggers and functions
    nodes.forEach((node) => {
        const nodeId = node.nodeId;
        
        if (node.nodeType === "trigger") {
            const triggerNode = node as WorkspaceNode<"trigger">;
            
            // Extract edges from trigger conditions (solid lines)
            const extractReferencedNodes = (condition: { uuid: string; state: string; positive: boolean; and: unknown; or: unknown }): string[] => {
                const referencedNodes: string[] = [];
                
                // Add the current condition's referenced node (including client and multyx)
                if (condition.uuid) {
                    referencedNodes.push(condition.uuid);
                }
                
                // Recursively check AND conditions
                if (condition.and && typeof condition.and === 'object' && condition.and !== null) {
                    referencedNodes.push(...extractReferencedNodes(condition.and as { uuid: string; state: string; positive: boolean; and: unknown; or: unknown }));
                }
                
                // Recursively check OR conditions
                if (condition.or && typeof condition.or === 'object' && condition.or !== null) {
                    referencedNodes.push(...extractReferencedNodes(condition.or as { uuid: string; state: string; positive: boolean; and: unknown; or: unknown }));
                }
                
                return referencedNodes;
            };
            
            // Create edges from trigger to each referenced node in condition (solid lines)
            const referencedNodeIds = extractReferencedNodes(triggerNode.node.condition);
            referencedNodeIds.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId, "dashed"));
            
            // Create edges from trigger to each referenced node in code.references (dashed lines)
            // Get references from both the node's code object (existing) and state codes (new)
            const triggerCodeUuid = triggerNode.node.code.uuid;
            const triggerCode = codes[triggerCodeUuid];
            const nodeReferences = triggerNode.node.code.references ?? [];
            const stateReferences = triggerCode?.references ?? [];
            
            // Combine both sources of references, removing duplicates
            const allReferences = [...new Set([...nodeReferences, ...stateReferences])];
            
            allReferences.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId));
        } else if (node.nodeType === "function") {
            const functionNode = node as WorkspaceNode<"function">;
            
            // Create edges from function to each referenced node in code.references (dashed lines)
            // Get references from both the node's code object (existing) and state codes (new)
            const functionCodeUuid = functionNode.node.code.uuid;
            const functionCode = codes[functionCodeUuid];
            const nodeReferences = functionNode.node.code.references ?? [];
            const stateReferences = functionCode?.references ?? [];
            
            // Combine both sources of references, removing duplicates
            const allReferences = [...new Set([...nodeReferences, ...stateReferences])];
            
            allReferences.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId));
        } else if (node.nodeType === "interactive") {
            const interactiveNode = node as WorkspaceNode<"interactive">;
            
            // Create edges from interactive to each referenced node in all event codes (dashed lines)
            // Get references from all event codes (initialize, join, leave, update)
            const allEventCodes = [
                interactiveNode.node.events.initialize,
                interactiveNode.node.events.join,
                interactiveNode.node.events.leave,
                interactiveNode.node.events.update
            ];
            
            // Collect all references from all event codes
            const allReferences = new Set<string>();
            allEventCodes.forEach(eventCode => {
                if (eventCode.references) {
                    eventCode.references.forEach(ref => allReferences.add(ref));
                }
            });
            
            // Create edges for each referenced node
            allReferences.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId));
        } else if (node.nodeType === "space") {
            const spaceNode = node as WorkspaceNode<"space">;
            
            // Create edges from space to each referenced node in code.references (dashed lines)
            // Get references from both the node's code object (existing) and state codes (new)
            const spaceCodeUuid = spaceNode.node.code.uuid;
            const spaceCode = codes[spaceCodeUuid];
            const nodeReferences = spaceNode.node.code.references ?? [];
            const stateReferences = spaceCode?.references ?? [];
            
            // Combine both sources of references, removing duplicates
            const allReferences = [...new Set([...nodeReferences, ...stateReferences])];
            
            allReferences.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId));
        } else if (node.nodeType === "client") {
            const clientNode = node as WorkspaceNode<"client">;
            
            // Create edges from client to each referenced node in code.references (dashed lines)
            const joinReferences = clientNode.node.join.references || [];
            const leaveReferences = clientNode.node.leave.references || [];
            const updateReferences = clientNode.node.update.references || [];
            
            // Combine both sources of references, removing duplicates
            const allReferences = [...new Set([...joinReferences, ...leaveReferences, ...updateReferences])];
            
            allReferences.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId));
        }
    });
    
    return edges;
};