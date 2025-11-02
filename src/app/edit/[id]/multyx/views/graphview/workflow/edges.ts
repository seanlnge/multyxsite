import type { Edge } from '@xyflow/react';
import type { WorkspaceNode } from '../../../reducer/types';
import { MarkerType } from '@xyflow/react';

export function extractWorkflowEdges(
    nodes: WorkspaceNode[],
    openCreateMenu?: (x: number, y: number, sourceNodeId: string, targetNodeId?: string) => void
): Edge[] {
    const edges: Edge[] = [];
    const edgeIds = new Set<string>();
    
    const typeToHexColor = (type: string): string => {
        switch (type) {
            case 'Client': return '#06b6d4'; // cyan-500
            case 'Client[]': return '#06b6d4';
            case 'Team': return '#10b981'; // emerald-500
            case 'State': return '#f43f5e'; // rose-500
            case 'Function': return '#78716c'; // stone-500
            case 'Trigger': return '#d946ef'; // fuchsia-500
            case 'Display': return '#f59e0b'; // amber-500
            case 'Signal': return '#94a3b8'; // slate-400
            case 'Race': return '#f97316'; // orange-500
            case 'Switch': return '#6366f1'; // indigo-500
            case 'Call': return '#22c55e'; // green-500
            case 'Receiver': return '#ef4444'; // red-500
            case 'RaceCase': return '#f97316'; // orange-500
            case 'SwitchCase': return '#6366f1'; // indigo-500
            case 'Multyx': return '#a855f7'; // purple-500
            case 'Random': return '#14b8a6'; // teal-500
            case 'Loop': return '#f97316'; // orange-500
            case 'If': return '#6366f1'; // indigo-500
            case 'Director': return '#f59e0b'; // amber-500
            case 'Script': return '#fb7185'; // rose-400
            default: return '#6366f1'; // fallback indigo-500
        }
    };
    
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
                width: 10,
                height: 10
            },
            data: {
                sourceNodeId,
                targetNodeId: target,
                openCreateMenu
            }
        });
    };
    
    // First pass: Create edges to context blocks for nodes that have context
    nodes.forEach(node => {
        const nodeData = node.node;
        if ("context" in nodeData && nodeData.context?.name) {
            const contextId = `${node.nodeId}-context`;
            const edgeId = `${node.nodeId}-context-connection`;
            if (edgeIds.has(edgeId)) return;
            edgeIds.add(edgeId);
            
            // Create edge from workflow node to its context block (transparent gray)
            edges.push({
                id: edgeId,
                source: node.nodeId,
                target: contextId,
                sourceHandle: 'context',
                targetHandle: 'context',
                type: 'custom',
                animated: false,
                interactionWidth: 20,
                style: { 
                    stroke: 'rgba(100, 116, 139, 0.5)', // transparent gray
                    strokeWidth: 2 
                },
                markerEnd: {
                    type: MarkerType.ArrowClosed,
                    color: 'rgba(100, 116, 139, 0.5)',
                    width: 10,
                    height: 10
                },
                data: {
                    sourceNodeId: node.nodeId,
                    targetNodeId: contextId,
                    openCreateMenu
                }
            });
        }
    });
    
    nodes.forEach(node => {
        switch (node.nodeType) {
            case 'trigger':
            case 'receiver':
            case 'call':
                const simpleNode = node.node;
                if (simpleNode.then) {
                    createEdge(node.nodeId, simpleNode.then, '#ffffff', 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
                
            case 'race':
                const raceNode = node.node;
                // Create edges from main race node to each case node (orange)
                raceNode.cases?.forEach((caseNodeId: string) => {
                    createEdge(node.nodeId, caseNodeId, '#f97316', 'case', 'case', node.nodeId, openCreateMenu); // orange-500
                });
                break;
                
            case 'switch':
                const switchNode = node.node;
                // Create edges from main switch node to each case node (indigo)
                switchNode.cases?.forEach((caseNodeId: string) => {
                    createEdge(node.nodeId, caseNodeId, '#6366f1', 'case', 'case', node.nodeId, openCreateMenu);
                });
                break;
                
            case 'raceCase':
                const raceCaseNode = node.node;
                if (raceCaseNode.then) {
                    createEdge(node.nodeId, raceCaseNode.then, '#ffffff', 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
                
            case 'switchCase':
                const switchCaseNode = node.node;
                if (switchCaseNode.then) {
                    createEdge(node.nodeId, switchCaseNode.then, '#ffffff', 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
            case 'random':
                const randomNode = node.node;
                (randomNode.cases || []).forEach((targetId: string) => {
                    if (targetId) {
                        createEdge(node.nodeId, targetId, '#14b8a6', 'case', 'then', node.nodeId, openCreateMenu); // teal-500
                    }
                });
                break;
            case 'loop':
                const loopNode = node.node;
                if (loopNode.body) {
                    createEdge(node.nodeId, loopNode.body, '#f97316', 'body', 'then', node.nodeId, openCreateMenu);
                }
                if (loopNode.then) {
                    createEdge(node.nodeId, loopNode.then, '#ffffff', 'after', 'then', node.nodeId, openCreateMenu);
                }
                break;
            case 'if':
                const ifNode = node.node;
                if (ifNode.then) {
                    createEdge(node.nodeId, ifNode.then, '#ffffff', 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
            case 'director':
                const directorNode = node.node;
                if (directorNode.then) {
                    createEdge(node.nodeId, directorNode.then, '#ffffff', 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
            case 'script':
                const scriptNode = node.node;
                if (scriptNode.then) {
                    createEdge(node.nodeId, scriptNode.then, '#ffffff', 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
            case 'action':
                const actionNode = node.node;
                if (actionNode.then) {
                    createEdge(node.nodeId, actionNode.then, '#ffffff', 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
        }
    });
    
    return edges;
}
