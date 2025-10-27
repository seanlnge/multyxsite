import type { Edge } from '@xyflow/react';
import type { WorkspaceNode } from '../../../reducer/types';
import { MarkerType } from '@xyflow/react';

export function extractWorkflowEdges(
    nodes: WorkspaceNode[],
    openCreateMenu?: (x: number, y: number, sourceNodeId: string, targetNodeId?: string) => void
): Edge[] {
    const edges: Edge[] = [];
    const edgeIds = new Set<string>();
    
    const createEdge = (
        source: string, 
        target: string, 
        color: string = '#ffffff',
        sourceHandleType: string,
        targetHandleType: string,
        sourceNodeId?: string,
        openCreateMenu?: (x: number, y: number, sourceNodeId: string, targetNodeId?: string) => void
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
                width: 20,
                height: 20
            },
            data: {
                sourceNodeId,
                targetNodeId: target,
                openCreateMenu
            }
        });
    };
    
    nodes.forEach(node => {
        switch (node.nodeType) {
            case 'trigger':
            case 'receiver':
            case 'call':
                const simpleNode = node.node as any;
                if (simpleNode.then) {
                    createEdge(node.nodeId, simpleNode.then, '#ffffff', 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
                
            case 'race':
                const raceNode = node.node as any;
                // Create edges from main race node to each case node (orange)
                raceNode.cases?.forEach((caseNodeId: string) => {
                    createEdge(node.nodeId, caseNodeId, '#f97316', 'case', 'case', node.nodeId, openCreateMenu); // orange-500
                });
                break;
                
            case 'switch':
                const switchNode = node.node as any;
                // Create edges from main switch node to each case node (indigo)
                switchNode.cases?.forEach((caseNodeId: string) => {
                    createEdge(node.nodeId, caseNodeId, '#6366f1', 'case', 'case', node.nodeId, openCreateMenu); // indigo-500
                });
                break;
                
            case 'raceCase':
                const raceCaseNode = node.node as any;
                if (raceCaseNode.then) {
                    createEdge(node.nodeId, raceCaseNode.then, '#ffffff', 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
                
            case 'switchCase':
                const switchCaseNode = node.node as any;
                if (switchCaseNode.then) {
                    createEdge(node.nodeId, switchCaseNode.then, '#ffffff', 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
        }
    });
    
    return edges;
}
