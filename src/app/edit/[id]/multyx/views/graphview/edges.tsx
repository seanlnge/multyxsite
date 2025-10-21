import type { WorkspaceCode, WorkspaceNode } from "../../reducer/types";
import type { Edge, EdgeTypes } from "@xyflow/react";
import { MarkerType } from "@xyflow/react";
import FloatingEdge from "./floatingedge";
import HoverableEdge from "./hoverableedge";
import WorkflowEdge from "./workflowedge";

export const edgeTypes: EdgeTypes = {
    floating: FloatingEdge as EdgeTypes["floating"],
    hoverable: HoverableEdge as EdgeTypes["hoverable"],
    workflow: WorkflowEdge,
};

// Function to extract all edges from trigger conditions and code references
export const extractEdgesFromWorkflow = (nodes: WorkspaceNode[], codes: Record<string, WorkspaceCode>, activeTab?: string): Edge[] => {
    const edges: Edge[] = [];
    const edgeIds: Set<string> = new Set<string>();

    const createEdge = (target: string, source: string, type: "trigger" | "reference" | "state" | "then") => {
        const edgeId = `${source}>${type}>${target}`;
        if(edgeIds.has(edgeId)) return;
        edgeIds.add(edgeId);

        // For workflow tab, use workflow edges for "then" connections
        const edgeType = (activeTab === 'workflow' && type === 'then') ? 'workflow' : 'hoverable';
        const color = type === "trigger" ? "#d946ef" : type === "state" ? "#f43f5e" : type === "then" ? "#ffffff" : undefined;
        
        // Find the source and target nodes
        const sourceNode = nodes.find(n => n.nodeId === source);
        const targetNode = nodes.find(n => n.nodeId === target);
        
        if (!sourceNode || !targetNode) return edgeId;

        edges.push({
            id: edgeId,
            source,
            sourceHandle: 'source',
            target,
            targetHandle: 'target',
            type: edgeType,
            markerEnd: { type: MarkerType.ArrowClosed, color: color },
            style: { stroke: color, strokeDasharray: type === "reference" ? '7,3' : undefined },
            data: {
                sourceNode,
                targetNode,
                edgeType: type
            }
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
            referencedNodeIds.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId, "trigger"));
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
            
            allReferences.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId, "reference"));
        } else if (node.nodeType === "team") {
            const teamNode = node as WorkspaceNode<"team">;
            
            // Create edges from team to each referenced node in all event codes (dashed lines)
            // Get references from all event codes (initialize, join, leave, update)
            const allEventCodes = [
                teamNode.node.events.initialize,
                teamNode.node.events.join,
                teamNode.node.events.leave,
                teamNode.node.events.update
            ];
            
            // Collect all references from all event codes
            const allReferences = new Set<string>();
            allEventCodes.forEach((eventCode: { references: string[]; }) => {
                if (eventCode.references) {
                    eventCode.references.forEach((ref: string) => allReferences.add(ref));
                }
            });
            
            // Create edges for each referenced node
            allReferences.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId, "reference"));
        } else if (node.nodeType === "state") {
            const stateNode = node as WorkspaceNode<"state">;
            
            // Create edges from state to each referenced node in code.references (dashed lines)
            const stateCodeUuid = stateNode.node.code.uuid;
            const stateCode = codes[stateCodeUuid];
            const nodeReferences = stateNode.node.code.references ?? [];
            const codeReferences = stateCode?.references ?? [];
            
            // Combine both sources of references, removing duplicates
            const allReferences = [...new Set([...nodeReferences, ...codeReferences])];
            
            allReferences.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId, "state"));
            
            // If perClient is true, create edge to Client node
            if (stateNode.node.perClient) {
                const clientNode = nodes.find(n => n.nodeType === "client");
                if (clientNode) {
                    createEdge(nodeId, clientNode.nodeId, "state");
                }
            }
        } else if (node.nodeType === "display") {
            const displayNode = node as WorkspaceNode<"display">;
            
            // Create edges from display to each referenced node in code.references (dashed lines)
            // Get references from both the node's code object (existing) and state codes (new)
            const displayCodeUuid = displayNode.node.code.uuid;
            const displayCode = codes[displayCodeUuid];
            const nodeReferences = displayNode.node.code.references ?? [];
            const stateReferences = displayCode?.references ?? [];
            
            // Combine both sources of references, removing duplicates
            const allReferences = [...new Set([...nodeReferences, ...stateReferences])];
            
            allReferences.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId, "reference"));
        } else if (node.nodeType === "client") {
            const clientNode = node as WorkspaceNode<"client">;
            
            // Create edges from client to each referenced node in code.references (dashed lines)
            const joinReferences = clientNode.node.join.references || [];
            const leaveReferences = clientNode.node.leave.references || [];
            const updateReferences = clientNode.node.update.references || [];
            
            // Combine both sources of references, removing duplicates
            const allReferences = [...new Set([...joinReferences, ...leaveReferences, ...updateReferences])];
            
            allReferences.forEach((referencedNodeId) => createEdge(nodeId, referencedNodeId, "reference"));
        }
    });
    
    // Create 'then' edges for workflow nodes
    nodes.forEach((node) => {
        const nodeId = node.nodeId;
        
        if (node.nodeType === "trigger") {
            const triggerNode = node as WorkspaceNode<"trigger">;
            if (triggerNode.node.then) {
                createEdge(nodeId, triggerNode.node.then, "then");
            }
        } else if (node.nodeType === "call") {
            const callNode = node as WorkspaceNode<"call">;
            if (callNode.node.then) {
                createEdge(nodeId, callNode.node.then, "then");
            }
        } else if (node.nodeType === "race") {
            const raceNode = node as WorkspaceNode<"race">;
            raceNode.node.functions.forEach((func) => {
                if (func.actionUuid) {
                    createEdge(nodeId, func.actionUuid, "then");
                }
            });
        } else if (node.nodeType === "switch") {
            const switchNode = node as WorkspaceNode<"switch">;
            switchNode.node.cases.forEach((caseItem) => {
                if (caseItem.actionUuid) {
                    createEdge(nodeId, caseItem.actionUuid, "then");
                }
            });
            if (switchNode.node.defaultAction) {
                createEdge(nodeId, switchNode.node.defaultAction, "then");
            }
        }
    });
    
    return edges;
};