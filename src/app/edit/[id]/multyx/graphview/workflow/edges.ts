import type { Edge } from '@xyflow/react';
import type { WorkspaceNode, WorkspaceNodeType } from '../../reducer/types';
import { MarkerType } from '@xyflow/react';
import { getNodeHexColor } from '../../nodes/nodeInfo';
import { useDarkMode } from '~/app/components/hooks/use-darkmode';

export function extractWorkflowEdges(
    nodes: WorkspaceNode[],
    openCreateMenu?: (sourceNodeId: string, targetNodeId?: string) => void
): Edge[] {
    const edges: Edge[] = [];
    const edgeIds = new Set<string>();
    
    // Check if dark mode is active
    const isDarkMode = useDarkMode();
    const defaultEdgeColor = isDarkMode ? '#ffffff' : '#000000';
    
    const createEdge = (
        source: string, 
        target: string, 
        color: string = defaultEdgeColor,
        sourceHandleType: string,
        targetHandleType: string,
        openCreateMenu?: (sourceNodeId: string, targetNodeId?: string) => void,
        order?: number
    ) => {
        const edgeId = `${source}-${target}`;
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
            case 'raceCase':
            case 'switchCase':
            case 'if':
            case 'director':
            case 'script':
            case 'action':
                const simpleNode = node as WorkspaceNode<"action">;
                if(simpleNode.node.then) createEdge(node.nodeId, simpleNode.node.then, defaultEdgeColor, 'then', 'then', openCreateMenu);
                break;
                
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
            case 'sequential':
                const sequentialNode = node as WorkspaceNode<"sequential">;
                sequentialNode.node.then.forEach((targetId: string, index: number) => {
                    createEdge(node.nodeId, targetId, '#a855f7', 'case', 'then', openCreateMenu, index + 1); // purple-500
                });
                break;
            case 'loop':
                const loopNode = node as WorkspaceNode<"loop">;
                if (loopNode.node.then) {
                    createEdge(node.nodeId, loopNode.node.then, defaultEdgeColor, 'then', 'then', openCreateMenu);
                }
                break;
        }
    });
    
    return edges;
}