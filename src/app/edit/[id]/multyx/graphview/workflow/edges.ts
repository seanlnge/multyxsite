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
    
    const typeToHexColor = (type: string): string => {
        // Handle special cases
        if (type === 'Client[]') return '#06b6d4'; // cyan-500
        if (type === 'Multyx') return '#a855f7'; // purple-500
        
        // Normalize type (capitalize first letter, lowercase rest)
        const normalized = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
        
        // Map to NodeType if possible
        const nodeTypeMap: Record<string, WorkspaceNodeType> = {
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
        openCreateMenu?: (sourceNodeId: string, targetNodeId?: string) => void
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
                openCreateMenu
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
                if (simpleNode.node.then) {
                    createEdge(node.nodeId, simpleNode.node.then, defaultEdgeColor, 'then', 'then', openCreateMenu);
                }
                break;
                
            case 'race':
                const raceNode = node as WorkspaceNode<"race">;
                // Create edges from main race node to each case node (orange) - no plus button
                raceNode.node.cases?.forEach((caseNodeId: string) => {
                    createEdge(node.nodeId, caseNodeId, '#f97316', 'case', 'case', undefined); // orange-500
                });
                break;
                
            case 'switch':
                const switchNode = node as WorkspaceNode<"switch">;
                // Create edges from main switch node to each case node (indigo) - no plus button
                switchNode.node.cases?.forEach((caseNodeId: string) => {
                    createEdge(node.nodeId, caseNodeId, '#6366f1', 'case', 'case', undefined);
                });
                break;
            case 'random':
                const randomNode = node as WorkspaceNode<"random">;
                (randomNode.node.cases || []).forEach((targetId: string) => {
                    if (targetId) {
                        createEdge(node.nodeId, targetId, '#14b8a6', 'case', 'then', openCreateMenu); // teal-500
                    }
                });
                break;
            case 'loop':
                const loopNode = node as WorkspaceNode<"loop">;
                if (loopNode.node.body) {
                    createEdge(node.nodeId, loopNode.node.body, '#f97316', 'body', 'then', openCreateMenu);
                }
                if (loopNode.node.then) {
                    createEdge(node.nodeId, loopNode.node.then, defaultEdgeColor, 'after', 'then', openCreateMenu);
                }
                break;
        }
    });
    
    return edges;
}