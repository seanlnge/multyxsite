import dagre from 'dagre';
import type { Node } from '@xyflow/react';
import type { WorkspaceNode } from '../../../reducer/types';

interface WorkflowNodeData {
    node: WorkspaceNode;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    [key: string]: any; // Allow additional properties for case nodes
}

// Calculate node dimensions based on type and content
function getNodeDimensions(node: WorkspaceNode): { width: number; height: number } {
    switch (node.nodeType) {
        case 'race':
            const raceNode = node.node as any;
            const raceHeight = Math.max(80, (raceNode.functions?.length || 0) * 40 + 40);
            return { width: 180, height: raceHeight };
            
        case 'switch':
            const switchNode = node.node as any;
            const switchHeight = Math.max(80, (switchNode.cases?.length || 0) * 40 + 40);
            return { width: 180, height: switchHeight };
            
        case 'trigger':
            const triggerNode = node.node as any;
            // Count conditions recursively
            const conditionCount = countConditions(triggerNode.condition);
            const triggerHeight = 60 + conditionCount * 30;
            return { width: 200, height: triggerHeight };
            
        case 'call':
            return { width: 120, height: 60 };
            
        default:
            return { width: 150, height: 80 };
    }
}

// Recursively count conditions in trigger condition tree
function countConditions(condition: any): number {
    if (!condition) return 0;
    
    let count = 1; // Current condition
    
    if (condition.and) {
        count += countConditions(condition.and);
    }
    
    if (condition.or) {
        count += countConditions(condition.or);
    }
    
    return count;
}

// Calculate minimum depth for each node by traversing "then" edges
function calculateNodeDepths(nodes: WorkspaceNode[]): Map<string, number> {
    const depths = new Map<string, number>();
    const visited = new Set<string>();
    
    // Find all initiator nodes (entry points)
    const initiatorNodes = nodes.filter(n => n.nodeType === 'trigger' || n.nodeType === 'receiver');
    
    // BFS from all initiator nodes
    const queue: { nodeId: string; depth: number }[] = [];
    initiatorNodes.forEach(node => {
        queue.push({ nodeId: node.nodeId, depth: 0 });
        depths.set(node.nodeId, 0);
    });
    
    while (queue.length > 0) {
        const { nodeId, depth } = queue.shift()!;
        
        if (visited.has(nodeId)) continue;
        visited.add(nodeId);
        
        const currentNode = nodes.find(n => n.nodeId === nodeId);
        if (!currentNode) continue;
        
        // Update depth if we found a shorter path
        const currentDepth = depths.get(nodeId) ?? Infinity;
        if (depth < currentDepth) {
            depths.set(nodeId, depth);
        }
        
        // Find all nodes this node connects to
        const nextNodeIds = getNextNodeIds(currentNode);
        
        nextNodeIds.forEach(nextNodeId => {
            if (!visited.has(nextNodeId)) {
                queue.push({ nodeId: nextNodeId, depth: depth + 1 });
            }
        });
    }
    
    return depths;
}

// Get all node IDs that this node connects to via "then" fields
function getNextNodeIds(node: WorkspaceNode): string[] {
    const nextIds: string[] = [];
    
    switch (node.nodeType) {
        case 'trigger':
            const triggerNode = node.node as any;
            if (triggerNode.then) {
                nextIds.push(triggerNode.then);
            }
            break;
            
        case 'receiver':
            const receiverNode = node.node as any;
            if (receiverNode.then) {
                nextIds.push(receiverNode.then);
            }
            break;
            
        case 'call':
            const callNode = node.node as any;
            if (callNode.then) {
                nextIds.push(callNode.then);
            }
            break;
            
        case 'race':
            const raceNode = node.node as any;
            raceNode.functions?.forEach((func: any) => {
                if (func.actionUuid) {
                    nextIds.push(func.actionUuid);
                }
            });
            break;
            
        case 'switch':
            const switchNode = node.node as any;
            switchNode.cases?.forEach((caseItem: any) => {
                if (caseItem.actionUuid) {
                    nextIds.push(caseItem.actionUuid);
                }
            });
            if (switchNode.defaultAction) {
                nextIds.push(switchNode.defaultAction);
            }
            break;
    }
    
    return nextIds;
}

export function getWorkflowLayout(
    nodes: WorkspaceNode[], 
    nodeData: Record<string, WorkflowNodeData>
): Node[] {
    if (nodes.length === 0) return [];
    
    // Create dagre graph
    const g = new dagre.graphlib.Graph();
    g.setGraph({ 
        rankdir: 'LR', 
        ranksep: 150, 
        nodesep: 50,
        edgesep: 20
    });
    g.setDefaultEdgeLabel(() => ({}));
    
    // Add nodes to dagre graph with dimensions
    nodes.forEach(node => {
        const { width, height } = getNodeDimensions(node);
        g.setNode(node.nodeId, { width, height });
    });
    
    // Add edges to dagre graph
    const depths = calculateNodeDepths(nodes);
    
    nodes.forEach(node => {
        const nextNodeIds = getNextNodeIds(node);
        nextNodeIds.forEach(nextNodeId => {
            // Only add edge if target node exists
            if (nodes.find(n => n.nodeId === nextNodeId)) {
                g.setEdge(node.nodeId, nextNodeId);
            }
        });
    });
    
    // Calculate layout
    dagre.layout(g);
    
    // Convert dagre nodes to ReactFlow nodes
    const positionedNodes: Node[] = [];
    
    g.nodes().forEach(nodeId => {
        const dagreNode = g.node(nodeId);
        if (dagreNode) {
            const nodeDataItem = nodeData[nodeId];
            if (nodeDataItem) {
                positionedNodes.push({
                    id: nodeId,
                    type: getNodeType(nodeDataItem.node.nodeType),
                    position: { x: dagreNode.x - dagreNode.width / 2, y: dagreNode.y - dagreNode.height / 2 },
                    data: nodeDataItem
                });
            }
        }
    });
    
    return positionedNodes;
}

export function getVerticalWorkflowLayout(
    nodes: WorkspaceNode[], 
    nodeData: Record<string, WorkflowNodeData>
): Node[] {
    if (nodes.length === 0) return [];
    
    // Calculate node depths using BFS from initiator
    const depths = calculateNodeDepths(nodes);
    
    // Group nodes by depth
    const nodesByDepth: Record<number, WorkspaceNode[]> = {};
    nodes.forEach(node => {
        const depth = depths.get(node.nodeId) ?? 0;
        if (!nodesByDepth[depth]) {
            nodesByDepth[depth] = [];
        }
        nodesByDepth[depth].push(node);
    });
    
    const positionedNodes: Node[] = [];
    const layerHeight = 40; // 40px height
    const layerGap = 40; // 40px gap
    const totalLayerHeight = layerHeight + layerGap;
    
    // Position nodes in layers
    Object.entries(nodesByDepth).forEach(([depthStr, layerNodes]) => {
        const depth = parseInt(depthStr);
        const y = depth * totalLayerHeight;
        
        // Center nodes horizontally within their layer
        const totalWidth = layerNodes.length * 220; // 200px node + 20px gap
        const startX = -totalWidth / 2;
        
        layerNodes.forEach((node, index) => {
            const x = startX + index * 220;
            const nodeDataItem = nodeData[node.nodeId];
            
            if (nodeDataItem) {
                positionedNodes.push({
                    id: node.nodeId,
                    type: getNodeType(node.nodeType),
                    position: { x, y },
                    data: nodeDataItem
                });
                
                // Add virtual case nodes for race/switch
                if (node.nodeType === 'race') {
                    const raceNode = node.node as any;
                    const functions = raceNode.functions || [];
                    const caseY = y + totalLayerHeight; // One layer below
                    
                    functions.forEach((func: any, caseIndex: number) => {
                        const caseX = x + (caseIndex - functions.length / 2) * 200;
                        positionedNodes.push({
                            id: `${node.nodeId}-case-${caseIndex}`,
                            type: 'raceCase',
                            position: { x: caseX, y: caseY },
                            data: { ...nodeDataItem, caseIndex, func }
                        });
                    });
                } else if (node.nodeType === 'switch') {
                    const switchNode = node.node as any;
                    const cases = switchNode.cases || [];
                    const caseY = y + totalLayerHeight;
                    
                    cases.forEach((caseItem: any, caseIndex: number) => {
                        const caseX = x + (caseIndex - cases.length / 2) * 200;
                        positionedNodes.push({
                            id: `${node.nodeId}-case-${caseIndex}`,
                            type: 'switchCase',
                            position: { x: caseX, y: caseY },
                            data: { ...nodeDataItem, caseIndex, caseItem }
                        });
                    });
                    
                    // Add default case if exists
                    if (switchNode.defaultAction) {
                        const defaultX = x + (cases.length - cases.length / 2) * 200;
                        positionedNodes.push({
                            id: `${node.nodeId}-case-default`,
                            type: 'switchCase',
                            position: { x: defaultX, y: caseY },
                            data: { ...nodeDataItem, isDefault: true }
                        });
                    }
                }
            }
        });
    });
    
    return positionedNodes;
}

// Map node types to ReactFlow node component types
function getNodeType(nodeType: string): string {
    switch (nodeType) {
        case 'race':
            return 'raceNode';
        case 'switch':
            return 'switchNode';
        case 'trigger':
            return 'triggerNode';
        case 'call':
            return 'callNode';
        case 'receiver':
            return 'receiverNode';
        case 'raceCase':
            return 'raceCase';
        case 'switchCase':
            return 'switchCase';
        default:
            return 'custom';
    }
}
