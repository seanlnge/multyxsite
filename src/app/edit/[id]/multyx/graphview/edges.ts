import type { Edge } from '@xyflow/react';
import type { WorkflowNode } from '@edit/reducer/types';

export function extractWorkflowEdges(
    nodes: WorkflowNode[],
    openCreateMenu?: (parentNodeId: string, beforeChildId?: string) => void,
    isDarkMode = false
): Edge[] {
    const edges: Edge[] = [];
    const edgeIds = new Set<string>();
    const nodesMap = new Map<string, WorkflowNode>();
    nodes.forEach(n => nodesMap.set(n.id, n));
    
    // Default edge color.
    const fallbackColor = isDarkMode ? "#ffffff" : "#ffffff";

    // Edge colors by parent workflow step type.
    const parentColorByType: Record<string, string> = {
        trigger: "#ffffff",
        loop: "#ef4444", // red-500
        if: "#a855f7",   // purple-500
    };
    
    const createEdge = (
        source: string, 
        target: string, 
        color: string,
        sourceHandleType: string,
        targetHandleType: string,
        createMenuFn?: (parentNodeId: string, beforeChildId?: string) => void,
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
                stroke: color,
                strokeWidth: 3
            },
            /* markerEnd: {
                type: MarkerType.ArrowClosed,
                color: color,
                width: 6,
                height: 6,

                //strokeWidth: 0,
            }, */
            data: {
                sourceNodeId: source,
                targetNodeId: target,
                openCreateMenu: createMenuFn,
            }
        });
    };
    
    nodes.forEach(n => {
        const nodeId = n.id;
        const color = parentColorByType[n.type] ?? fallbackColor;
        (Array.isArray(n.body) ? n.body : []).forEach((child) => {
            if (!child?.id) return;
            if (!nodesMap.has(child.id)) return;
            createEdge(nodeId, child.id, color, "body", "body", openCreateMenu);
        });
    });
    
    return edges;
}
