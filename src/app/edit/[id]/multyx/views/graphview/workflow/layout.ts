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
            return { width: 200, height: 40 };
            
        case 'switch':
            return { width: 200, height: 40 };
            
        case 'raceCase':
            return { width: 160, height: 40 };
            
        case 'switchCase':
            return { width: 160, height: 40 };
            
        case 'trigger':
            return { width: 200, height: 40 };
            
        case 'receiver':
            return { width: 200, height: 40 };
            
        case 'call':
            return { width: 200, height: 40 };
        
        case 'random':
            return { width: 120, height: 40 };
        case 'loop':
            return { width: 200, height: 40 };
        case 'if':
            return { width: 200, height: 40 };
        case 'director':
            return { width: 200, height: 40 };
        case 'script':
            return { width: 200, height: 40 };
        case 'action':
            return { width: 200, height: 40 };
            
        default:
            return { width: 150, height: 40 };
    }
}

// Helper function to get next node IDs for recursive processing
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
        
        case 'random':
            const randomNode = (node as WorkspaceNode<"random">).node;
            nextIds.push(...randomNode.cases);
            break;
        case 'loop':
            const loopNode = (node as WorkspaceNode<"loop">).node;
            if (loopNode.body) nextIds.push(loopNode.body);
            if (loopNode.then) nextIds.push(loopNode.then);
            break;
        case 'if':
            const ifNode = (node as WorkspaceNode<"if">).node;
            if (ifNode.then) nextIds.push(ifNode.then);
            break;
        case 'director':
            const directorNode = (node as WorkspaceNode<"director">).node;
            if (directorNode.then) nextIds.push(directorNode.then);
            break;
        case 'script':
            const scriptNode = (node as WorkspaceNode<"script">).node;
            if (scriptNode.then) nextIds.push(scriptNode.then);
            break;
        case 'action':
            const actionNode = (node as WorkspaceNode<"action">).node;
            if (actionNode.then) nextIds.push(actionNode.then);
            break;
    }
    
    return nextIds;
}

// Get all case IDs for race or switch nodes
function getCaseIds(node: WorkspaceNode): string[] {
    const nodeData = node.node as any;
    return nodeData.cases || [];
}

// Recursive DFS to build layer structure
function buildLayerStructure(
    nodeId: string,
    nodesMap: Map<string, WorkspaceNode>,
    nodeLayers: string[][],
    depth: number = 0
): void {
    const node = nodesMap.get(nodeId);
    if (!node) return;
    
    // Ensure layer array is large enough
    while (nodeLayers.length <= depth) {
        nodeLayers.push([]);
    }
    
    // Add node to appropriate layer (only if not already added)
    const layer = nodeLayers[depth]!; // Layer is guaranteed to exist after the while loop
    if (!layer.includes(nodeId)) {
        layer.push(nodeId);
    }
    
    // Handle race and switch nodes specially - iterate through their cases
    if (node.nodeType === 'race' || node.nodeType === 'switch') {
        const caseIds = getCaseIds(node);
        caseIds.forEach(caseId => {
            buildLayerStructure(caseId, nodesMap, nodeLayers, depth + 1);
        });
    } else {
        // For other nodes, follow the "then" field
        const nextIds = getNextNodeIds(node);
        nextIds.forEach(nextId => {
            buildLayerStructure(nextId, nodesMap, nodeLayers, depth + 1);
        });
    }
}

export function getWorkflowLayout(
    nodes: WorkspaceNode[], 
    nodeData: Record<string, WorkflowNodeData>
): Node[] {
    if (nodes.length === 0) return [];
    
    // Build nodes map for fast lookup
    const nodesMap = new Map<string, WorkspaceNode>();
    nodes.forEach(node => nodesMap.set(node.nodeId, node));
    
    // Initialize layer structure (2D array)
    const nodeLayers: string[][] = [];
    
    // Find all initiator nodes (triggers and receivers)
    const initiatorNodes = nodes.filter(n => n.nodeType === 'trigger' || n.nodeType === 'receiver');
    
    // Build layer structure starting from each initiator
    initiatorNodes.forEach(node => {
        buildLayerStructure(node.nodeId, nodesMap, nodeLayers, 0);
    });
    
    // Find the maximum layer length
    const maxLayerLength = Math.max(...nodeLayers.map(layer => layer.length), 1);
    
    // Calculate full workflow width: 300px per node in max layer
    const fullWorkflowWidth = 300 * maxLayerLength;
    
    // Constants for positioning
    const gap = 50; // Gap between nodes
    
    // Position nodes in layers
    const positionedNodes: Node[] = [];
    
    nodeLayers.forEach((layer, depth) => {
        const layerLength = layer.length;
        const y = depth * 120; // 120px per layer
        
        // Calculate total node widths for this layer
        const totalNodeWidth = layer.reduce((sum, nodeId) => {
            const nodeDataItem = nodeData[nodeId];
            if (nodeDataItem) {
                const width = getNodeDimensions(nodeDataItem.node).width;
                return sum + width;
            }
            return sum;
        }, 0);
        
        // Calculate total spacing needed
        const totalGaps = (layerLength - 1) * gap;
        const totalOccupiedWidth = totalNodeWidth + totalGaps;
        
        // Calculate starting x position to center this layer
        const startX = -fullWorkflowWidth / 2 + (fullWorkflowWidth - totalOccupiedWidth) / 2;
        
        // Position each node
        let currentX = startX;
        layer.forEach((nodeId, index) => {
            const nodeDataItem = nodeData[nodeId];
            
            if (nodeDataItem) {
                const { width, height } = getNodeDimensions(nodeDataItem.node);
                
                positionedNodes.push({
                    id: nodeId,
                    type: getNodeType(nodeDataItem.node.nodeType),
                    position: { x: currentX, y: y - height / 2 },
                    data: nodeDataItem
                });
                
                // Move to next node position
                currentX += width + gap;
            }
        });
    });
    
    // Handle orphaned nodes (nodes not in the layer structure)
    const placedNodeIds = new Set(positionedNodes.map(n => n.id));
    const orphanedNodes = nodes.filter(n => !placedNodeIds.has(n.nodeId));
    
    if (orphanedNodes.length > 0) {
        // Position orphaned nodes to the right of the workflow
        const xOffset = fullWorkflowWidth / 2 + 200;
        orphanedNodes.forEach((node, index) => {
            const nodeDataItem = nodeData[node.nodeId];
            if (nodeDataItem) {
                const { width, height } = getNodeDimensions(nodeDataItem.node);
                const y = index * 100; // Stack vertically
                
                positionedNodes.push({
                    id: node.nodeId,
                    type: getNodeType(node.nodeType),
                    position: { x: xOffset, y: y - height / 2 },
                    data: nodeDataItem
                });
            }
        });
    }
    
    return positionedNodes;
}

export function getVerticalWorkflowLayout(
    nodes: WorkspaceNode[], 
    nodeData: Record<string, WorkflowNodeData>
): Node[] {
    if (nodes.length === 0) return [];
    
    // Build nodes map for fast lookup
    const nodesMap = new Map<string, WorkspaceNode>();
    nodes.forEach(node => nodesMap.set(node.nodeId, node));
    
    // Initialize layer structure (2D array)
    const nodeLayers: string[][] = [];
    
    // Find all initiator nodes (triggers and receivers)
    const initiatorNodes = nodes.filter(n => n.nodeType === 'trigger' || n.nodeType === 'receiver');
    
    // Build layer structure starting from each initiator
    initiatorNodes.forEach(node => {
        buildLayerStructure(node.nodeId, nodesMap, nodeLayers, 0);
    });
    
    // Find the maximum layer length
    const maxLayerLength = Math.max(...nodeLayers.map(layer => layer.length), 1);
    
    // Calculate full workflow width: 300px per node in max layer
    const fullWorkflowWidth = 300 * maxLayerLength;
    
    // Constants for positioning
    const gap = 50; // Gap between nodes
    
    const positionedNodes: Node[] = [];
    
    // Position nodes in layers
    nodeLayers.forEach((layer, depth) => {
        const layerLength = layer.length;
        const y = depth * 120; // 120px per layer
        
        // Calculate total node widths for this layer
        const totalNodeWidth = layer.reduce((sum, nodeId) => {
            const nodeDataItem = nodeData[nodeId];
            if (nodeDataItem) {
                const width = getNodeDimensions(nodeDataItem.node).width;
                return sum + width;
            }
            return sum;
        }, 0);
        
        // Calculate total spacing needed
        const totalGaps = (layerLength - 1) * gap;
        const totalOccupiedWidth = totalNodeWidth + totalGaps;
        
        // Calculate starting x position to center this layer
        const startX = -fullWorkflowWidth / 2 + (fullWorkflowWidth - totalOccupiedWidth) / 2;
        
        // Position each node
        let currentX = startX;
        layer.forEach((nodeId, index) => {
            const nodeDataItem = nodeData[nodeId];
            
            if (nodeDataItem) {
                const { width, height } = getNodeDimensions(nodeDataItem.node);
                
                positionedNodes.push({
                    id: nodeId,
                    type: getNodeType(nodeDataItem.node.nodeType),
                    position: { x: currentX, y: y - height / 2 },
                    data: nodeDataItem
                });
                
                // Move to next node position
                currentX += width + gap;
            }
        });
    });
    
    // Handle orphaned nodes (nodes not in the layer structure)
    const placedNodeIds = new Set(positionedNodes.map(n => n.id));
    const orphanedNodes = nodes.filter(n => !placedNodeIds.has(n.nodeId));
    
    if (orphanedNodes.length > 0) {
        // Position orphaned nodes to the right of the workflow
        const xOffset = fullWorkflowWidth / 2 + 200;
        orphanedNodes.forEach((node, index) => {
            const nodeDataItem = nodeData[node.nodeId];
            if (nodeDataItem) {
                const { width, height } = getNodeDimensions(nodeDataItem.node);
                const y = index * 100; // Stack vertically
                
                positionedNodes.push({
                    id: node.nodeId,
                    type: getNodeType(node.nodeType),
                    position: { x: xOffset, y: y - height / 2 },
                    data: nodeDataItem
                });
            }
        });
    }
    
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
        case 'random':
            return 'randomNode';
        case 'loop':
            return 'loopNode';
        case 'if':
            return 'ifNode';
        case 'director':
            return 'directorNode';
        case 'script':
            return 'scriptNode';
        case 'action':
            return 'actionNode';
        default:
            return 'custom';
    }
}