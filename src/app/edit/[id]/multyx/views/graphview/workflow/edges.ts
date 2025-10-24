import type { Edge } from '@xyflow/react';
import type { WorkspaceNode } from '../../../reducer/types';
import { MarkerType } from '@xyflow/react';

export function extractWorkflowEdges(nodes: WorkspaceNode[]): Edge[] {
    const edges: Edge[] = [];
    const edgeIds = new Set<string>();
    
    const createEdge = (
        source: string, 
        target: string, 
        color: string = '#ffffff',
        edgeType: 'then' | 'case' = 'then'
    ) => {
        const edgeId = `${source}-${target}-${edgeType}`;
        if (edgeIds.has(edgeId)) return;
        edgeIds.add(edgeId);
        
        edges.push({
            id: edgeId,
            source,
            target,
            type: 'smoothstep', // or 'straight' for simpler edges
            animated: false,
            style: { 
                stroke: color, 
                strokeWidth: 2 
            },
            markerEnd: {
                type: MarkerType.ArrowClosed,
                color: color,
                width: 20,
                height: 20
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
                    createEdge(node.nodeId, simpleNode.then, '#ffffff', 'then');
                }
                break;
                
            case 'race':
                const raceNode = node.node as any;
                // Create edges from main race node to each case node (orange)
                raceNode.functions?.forEach((func: any, index: number) => {
                    const caseNodeId = `${node.nodeId}-case-${index}`;
                    createEdge(node.nodeId, caseNodeId, '#f97316', 'case'); // orange-500
                    
                    // Create edges from case nodes to their targets (white)
                    if (func.actionUuid) {
                        createEdge(caseNodeId, func.actionUuid, '#ffffff', 'then');
                    }
                });
                break;
                
            case 'switch':
                const switchNode = node.node as any;
                // Create edges from main switch node to each case node (indigo)
                switchNode.cases?.forEach((caseItem: any, index: number) => {
                    const caseNodeId = `${node.nodeId}-case-${index}`;
                    createEdge(node.nodeId, caseNodeId, '#6366f1', 'case'); // indigo-500
                    
                    // Create edges from case nodes to their targets (white)
                    if (caseItem.actionUuid) {
                        createEdge(caseNodeId, caseItem.actionUuid, '#ffffff', 'then');
                    }
                });
                
                // Handle default case
                if (switchNode.defaultAction) {
                    const defaultCaseNodeId = `${node.nodeId}-case-default`;
                    createEdge(node.nodeId, defaultCaseNodeId, '#6366f1', 'case');
                    createEdge(defaultCaseNodeId, switchNode.defaultAction, '#ffffff', 'then');
                }
                break;
        }
    });
    
    return edges;
}
