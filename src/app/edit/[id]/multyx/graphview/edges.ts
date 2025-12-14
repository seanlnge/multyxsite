import type { Edge } from '@xyflow/react';
import type { WorkspaceNode, WorkflowNodeType } from '@edit/reducer/types';
import { MarkerType } from '@xyflow/react';
import { isWorkflowNodeType } from '@edit/utils';
import { getNodeHexColor } from '@edit/nodes/nodeInfo';

export function extractWorkflowEdges(
    nodes: WorkspaceNode[],
    openCreateMenu?: (sourceNodeId: string, targetNodeId?: string) => void,
    isDarkMode = false
): Edge[] {
    const edges: Edge[] = [];
    const edgeIds = new Set<string>();
    const nodesMap = new Map<string, WorkspaceNode>();
    nodes.forEach(n => nodesMap.set(n.nodeId, n));
    
    // Default edge color: inherit from the trigger that spawned this chain (fallback to trigger color).
    // This is intentionally NOT black/white so it matches the workflow's initiator visually.
    const fallbackTriggerColor = getNodeHexColor('trigger');

    // Map nodeId -> originating trigger color (for "then" chains)
    const triggerColorByNodeId = new Map<string, string>();

    const markThenChain = (startId: string | undefined, color: string) => {
        let currentId: string | undefined = startId;
        while (currentId) {
            if (triggerColorByNodeId.has(currentId)) break;
            const currentNode = nodesMap.get(currentId);
            if (!currentNode) break;
            triggerColorByNodeId.set(currentId, color);

            const next = (currentNode.node as { then?: unknown }).then;
            if (typeof next === 'string') {
                currentId = next;
            } else {
                break;
            }
        }
    };

    // Seed per-trigger chain colors (today triggers share a color, but this keeps logic scoped per head).
    nodes.forEach(n => {
        if (n.nodeType !== 'trigger') return;
        markThenChain(n.nodeId, getNodeHexColor('trigger'));
    });

    const bodyParentColor: Record<string, string> = {
        loop: '#ef4444',    // red-500
        if: '#a855f7',      // purple-500
    };

    // Map of nodeId to inherited body color
    const bodyColorMap = new Map<string, string>();

    const markBodyChain = (startId: string | undefined, color: string) => {
        let currentId: string | undefined = startId;
        while (currentId) {
            if (bodyColorMap.has(currentId)) break;
            const currentNode = nodesMap.get(currentId);
            if (!currentNode) break;
            bodyColorMap.set(currentId, color);
            const next = (currentNode.node as { then?: unknown }).then;
            if (typeof next === 'string') {
                currentId = next;
            } else {
                break;
            }
        }
    };
    
    const createEdge = (
        source: string, 
        target: string, 
        color: string = fallbackTriggerColor,
        sourceHandleType: string,
        targetHandleType: string,
        createMenuFn?: (sourceNodeId: string, targetNodeId?: string) => void,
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
                strokeWidth: 8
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
        if (!isWorkflowNodeType(n.nodeType)) return;
        const node = n.node as WorkspaceNode<WorkflowNodeType>["node"];
        const nodeId = n.nodeId;
        const nodeType = n.nodeType;

        const edgeColor =
            bodyColorMap.get(nodeId) ??
            triggerColorByNodeId.get(nodeId) ??
            fallbackTriggerColor;
        if (node.then) {
            createEdge(nodeId, node.then, edgeColor, 'then', 'then', openCreateMenu);
        }

        if("body" in node && node.body !== undefined) {
            const color = bodyParentColor[nodeType] ?? edgeColor;
            markBodyChain(node.body, color);
            createEdge(nodeId, node.body, color, 'body', 'then', openCreateMenu);
        }
    });
    
    return edges;
}
