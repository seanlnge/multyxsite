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
    
    // Use passed in dark mode value
    const defaultEdgeColor = isDarkMode ? '#ffffff' : '#000000';
    const bodyParentColor: Record<string, string> = {
        loop: '#ef4444',       // red-500
        if: '#a855f7',         // purple-500
        switchCase: '#6366f1', // indigo-500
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
        openCreateMenu?: (sourceNodeId: string, targetNodeId?: string) => void,
        order?: number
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
                openCreateMenu,
                order
            }
        });
    };
    
    nodes.forEach(node => {
        switch (node.nodeType) {
            case 'trigger':
            case 'receiver':
            case 'call':
            case 'director':
            case 'script':
            case 'action': {
                const simpleNode = node as WorkspaceNode<"action">;
                const edgeColor = bodyColorMap.get(node.nodeId) ?? defaultEdgeColor;
                if(simpleNode.node.then) createEdge(node.nodeId, simpleNode.node.then, edgeColor, 'then', 'then', openCreateMenu);
                break;
            }
            case 'raceCase':
            case 'switchCase': {
                const caseNode = node as WorkspaceNode<"switchCase">;
                if (caseNode.node.body) {
                    const color = bodyParentColor.switchCase;
                    markBodyChain(caseNode.node.body, color);
                    createEdge(node.nodeId, caseNode.node.body, color, 'body', 'then', openCreateMenu);
                }
                const edgeColor = bodyColorMap.get(node.nodeId) ?? defaultEdgeColor;
                if (caseNode.node.body) {
                    // handled above, ensure chain colored
                }
                if(caseNode.node.then) {
                    createEdge(node.nodeId, caseNode.node.then, edgeColor, 'then', 'then', openCreateMenu);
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
                if (ifNode.node.body) {
                    // handled above
                }
                if (ifNode.node.then) {
                    createEdge(node.nodeId, ifNode.node.then, edgeColor, 'then', 'then', openCreateMenu);
                }
                break;
            }
                
            case 'race':
                const raceNode = node as WorkspaceNode<"race">;
                // Create edges from main race node to each case node (orange) - no plus button
                raceNode.node.cases.forEach((caseNodeId: string) => {
                    createEdge(node.nodeId, caseNodeId, '#f97316', 'case', 'case', undefined); // orange-500
                });
                break;
                
            case 'switch':
                const switchNode = node as WorkspaceNode<"switch">;
                // Create edges from main switch node to each case node (indigo) - no plus button
                switchNode.node.cases.forEach((caseNodeId: string) => {
                    createEdge(node.nodeId, caseNodeId, '#6366f1', 'case', 'case', undefined);
                });
                break;
            case 'random':
                const randomNode = node as WorkspaceNode<"random">;
                randomNode.node.cases.forEach((targetId: string) => {
                    createEdge(node.nodeId, targetId, '#14b8a6', 'case', 'then', openCreateMenu); // teal-500
                });
                break;
            case 'loop':
                const loopNode = node as WorkspaceNode<"loop">;
                if (loopNode.node.body) {
                    const color = bodyParentColor.loop;
                    markBodyChain(loopNode.node.body, color);
                    createEdge(node.nodeId, loopNode.node.body, color, 'body', 'then', openCreateMenu);
                }
                const loopEdgeColor = bodyColorMap.get(node.nodeId) ?? defaultEdgeColor;
                if (loopNode.node.body) {
                    // handled above
                }
                if (loopNode.node.then) {
                    createEdge(node.nodeId, loopNode.node.then, loopEdgeColor, 'then', 'then', openCreateMenu);
                }
                break;
        }
    });
    
    return edges;
}