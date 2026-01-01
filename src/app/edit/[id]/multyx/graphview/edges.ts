import { MarkerType, type Edge } from '@xyflow/react';
import type { WorkflowNode } from '@edit/reducer/types';

export function extractWorkflowEdges(
    nodes: WorkflowNode[],
    isDarkMode = false
): Edge[] {
    const edges: Edge[] = [];
    const edgeIds = new Set<string>();
    const nodesMap = new Map<string, WorkflowNode>();
    nodes.forEach(n => nodesMap.set(n.id, n));
    
    // Default edge color.
    const fallbackColor = isDarkMode ? "#ffffff" : "#ffffff";
    
    const createEdge = (
        source: string, 
        target: string, 
        sourceHandleType: string,
        targetHandleType: string
    ) => {
        const edgeId = `${source}-${sourceHandleType}-${target}`;
        if (edgeIds.has(edgeId)) return;
        edgeIds.add(edgeId);
        
        edges.push({
            id: edgeId,
            source,
            target,
            sourceHandle: sourceHandleType,
            targetHandle: targetHandleType,
            type: 'custom',
            animated: false,
            interactionWidth: 20,
            style: { 
                stroke: fallbackColor,
                strokeWidth: 3
            },
            markerEnd: {
                type: MarkerType.Arrow,
                color: fallbackColor,
                width: 6,
                height: 6,
                strokeWidth: 3,
            },
            data: {
                sourceNodeId: source,
                targetNodeId: target,
            }
        });
    };
    
    nodes.forEach(n => {
        const nodeId = n.id;
        (Array.isArray(n.body) ? n.body : []).forEach((child) => {
            if (!child?.id) return;
            if (!nodesMap.has(child.id)) return;
            createEdge(nodeId, child.id, "body", "body");
        });
    });
    
    return edges;
}
