import type { Edge } from '@xyflow/react';
import type { WorkspaceNode } from '../../reducer/types';
import { MarkerType } from '@xyflow/react';

export function extractWorkflowEdges(
    nodes: WorkspaceNode[],
    openCreateMenu?: (sourceNodeId: string, targetNodeId?: string) => void,
    isDarkMode = false
): Edge[] {
    const edges: Edge[] = [];
    const edgeIds = new Set<string>();
    const nodesMap = new Map<string, WorkspaceNode>();
    nodes.forEach(n => nodesMap.set(n.nodeId, n));
    
    const defaultEdgeColor = isDarkMode ? '#ffffff' : '#000000';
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
        color: string = defaultEdgeColor,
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
                strokeWidth: 2 
            },
            markerEnd: {
                type: MarkerType.ArrowClosed,
                color: color,
                width: 10,
                height: 10
            },
            data: {
                sourceNodeId: source,
                targetNodeId: target,
                openCreateMenu: createMenuFn,
            }
        });
    };
    
    nodes.forEach(node => {
        switch (node.nodeType) {
            case 'trigger':
            case 'script':
            case 'action': {
                const simpleNode = node as WorkspaceNode<"trigger" | "script" | "action">;
                const edgeColor = bodyColorMap.get(node.nodeId) ?? defaultEdgeColor;
                if (simpleNode.node.then) {
                    createEdge(node.nodeId, simpleNode.node.then, edgeColor, 'then', 'then', openCreateMenu);
                }
                break;
            }
            case 'if': {
                const ifNode = node as WorkspaceNode<"if">;
                if (ifNode.node.body) {
                    const color = bodyParentColor.if;
                    markBodyChain(ifNode.node.body, color);
                    createEdge(node.nodeId, ifNode.node.body, color, 'body', 'then', openCreateMenu);
                }
                const edgeColor = bodyColorMap.get(node.nodeId) ?? defaultEdgeColor;
                if (ifNode.node.then) {
                    createEdge(node.nodeId, ifNode.node.then, edgeColor, 'then', 'then', openCreateMenu);
                }
                break;
            }
            case 'loop': {
                const loopNode = node as WorkspaceNode<"loop">;
                if (loopNode.node.body) {
                    const color = bodyParentColor.loop;
                    markBodyChain(loopNode.node.body, color);
                    createEdge(node.nodeId, loopNode.node.body, color, 'body', 'then', openCreateMenu);
                }
                const loopEdgeColor = bodyColorMap.get(node.nodeId) ?? defaultEdgeColor;
                if (loopNode.node.then) {
                    createEdge(node.nodeId, loopNode.node.then, loopEdgeColor, 'then', 'then', openCreateMenu);
                }
                break;
            }
        }
    });
    
    return edges;
}
