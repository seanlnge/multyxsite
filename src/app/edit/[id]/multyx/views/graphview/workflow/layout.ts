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
            return { width: 180, height: 80 };
            
        case 'switch':
            return { width: 180, height: 80 };
            
        case 'raceCase':
            return { width: 160, height: 40 };
            
        case 'switchCase':
            return { width: 160, height: 40 };
            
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
            
            
        case 'raceCase':
            const raceCaseNode = node.node as any;
            if (raceCaseNode.then) {
                nextIds.push(raceCaseNode.then);
            }
            break;
            
        case 'switchCase':
            const switchCaseNode = node.node as any;
            if (switchCaseNode.then) {
                nextIds.push(switchCaseNode.then);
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
    
    // Add case nodes to appropriate depths
    nodes.forEach(node => {
        if (node.nodeType === 'raceCase' || node.nodeType === 'switchCase') {
            const parentId = (node.node as any).parentRaceId || (node.node as any).parentSwitchId;
            const parentDepth = depths.get(parentId) ?? 0;
            const caseDepth = parentDepth + 1;
            
            if (!nodesByDepth[caseDepth]) {
                nodesByDepth[caseDepth] = [];
            }
            nodesByDepth[caseDepth].push(node);
        }
    });
    
    const positionedNodes: Node[] = [];
    const layerHeight = 40; // 40px height
    const layerGap = 80; // 80px gap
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
