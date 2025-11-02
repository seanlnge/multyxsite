import type { Edge } from '@xyflow/react';
import type { WorkspaceNode, NodeType } from '../../../reducer/types';
import { MarkerType } from '@xyflow/react';
import { getNodeHexColor } from '../../../nodes/nodeInfo';
import { useDarkMode } from '~/app/components/hooks/use-darkmode';

export function extractWorkflowEdges(
    nodes: WorkspaceNode[],
    openCreateMenu?: (x: number, y: number, sourceNodeId: string, targetNodeId?: string) => void
): Edge[] {
    const edges: Edge[] = [];
    const edgeIds = new Set<string>();
    
    // Check if dark mode is active
    const isDarkMode = useDarkMode();
    const defaultEdgeColor = isDarkMode ? '#ffffff' : '#000000';
    
    const typeToHexColor = (type: string): string => {
        // Handle special cases
        if (type === 'Client[]') return '#06b6d4'; // cyan-500
        if (type === 'Multyx') return '#a855f7'; // purple-500
        
        // Normalize type (capitalize first letter, lowercase rest)
        const normalized = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
        
        // Map to NodeType if possible
        const nodeTypeMap: Record<string, NodeType> = {
            'Client': 'client',
            'Team': 'team',
            'State': 'state',
            'Function': 'function',
            'Trigger': 'trigger',
            'Display': 'display',
            'Signal': 'signal',
            'Race': 'race',
            'Switch': 'switch',
            'Call': 'call',
            'Receiver': 'receiver',
            'Racecase': 'raceCase',
            'Switchcase': 'switchCase',
            'Random': 'random',
            'Loop': 'loop',
            'If': 'if',
            'Director': 'director',
            'Script': 'script',
            'Action': 'action'
        };
        
        const nodeType = nodeTypeMap[normalized];
        if (nodeType) {
            return getNodeHexColor(nodeType);
        }
        
        return '#6366f1'; // fallback indigo-500
    };
    
    const createEdge = (
        source: string, 
        target: string, 
        color: string = defaultEdgeColor,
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
                    createEdge(node.nodeId, simpleNode.then, defaultEdgeColor, 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
                
            case 'race':
                const raceNode = node.node;
                // Create edges from main race node to each case node (orange) - no plus button
                raceNode.cases?.forEach((caseNodeId: string) => {
                    createEdge(node.nodeId, caseNodeId, '#f97316', 'case', 'case', node.nodeId, undefined); // orange-500
                });
                break;
                
            case 'switch':
                const switchNode = node.node;
                // Create edges from main switch node to each case node (indigo) - no plus button
                switchNode.cases?.forEach((caseNodeId: string) => {
                    createEdge(node.nodeId, caseNodeId, '#6366f1', 'case', 'case', node.nodeId, undefined);
                });
                break;
                
            case 'raceCase':
                const raceCaseNode = node.node;
                if (raceCaseNode.then) {
                    createEdge(node.nodeId, raceCaseNode.then, defaultEdgeColor, 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
                
            case 'switchCase':
                const switchCaseNode = node.node;
                if (switchCaseNode.then) {
                    createEdge(node.nodeId, switchCaseNode.then, defaultEdgeColor, 'then', 'then', node.nodeId, openCreateMenu);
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
                    createEdge(node.nodeId, loopNode.then, defaultEdgeColor, 'after', 'then', node.nodeId, openCreateMenu);
                }
                break;
            case 'if':
                const ifNode = node.node;
                if (ifNode.then) {
                    createEdge(node.nodeId, ifNode.then, defaultEdgeColor, 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
            case 'director':
                const directorNode = node.node;
                if (directorNode.then) {
                    createEdge(node.nodeId, directorNode.then, defaultEdgeColor, 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
            case 'script':
                const scriptNode = node.node;
                if (scriptNode.then) {
                    createEdge(node.nodeId, scriptNode.then, defaultEdgeColor, 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
            case 'action':
                const actionNode = node.node;
                if (actionNode.then) {
                    createEdge(node.nodeId, actionNode.then, defaultEdgeColor, 'then', 'then', node.nodeId, openCreateMenu);
                }
                break;
        }
    });
    
    return edges;
}