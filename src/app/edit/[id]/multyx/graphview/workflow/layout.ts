import type { Node } from '@xyflow/react';
import type { WorkspaceNode } from '../../reducer/types';
import dagre from 'dagre';

interface WorkflowNodeData {
    node: WorkspaceNode;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    [key: string]: any; // Allow additional properties for case nodes
}

// Calculate node dimensions based on type and content
// Returns width that accounts for context block if present
function getNodeDimensions(node: WorkspaceNode): { width: number; height: number } {
    let baseWidth = 200;
    let height = 40;
    
    switch (node.nodeType) {
        case 'race':
            baseWidth = 200;
            break;
        case 'switch':
            baseWidth = 200;
            break;
        case 'raceCase':
            baseWidth = 160;
            break;
        case 'switchCase':
            baseWidth = 160;
            break;
        case 'trigger':
            baseWidth = 200;
            break;
        case 'receiver':
            baseWidth = 200;
            break;
        case 'call':
            baseWidth = 200;
            break;
        case 'random':
            baseWidth = 120;
            break;
        case 'sequential':
            baseWidth = 120;
            break;
        case 'loop':
            baseWidth = 200;
            break;
        case 'if':
            baseWidth = 200;
            break;
        case 'director':
            baseWidth = 200;
            break;
        case 'script':
            baseWidth = 200;
            break;
        case 'action':
            baseWidth = 200;
            break;
        default:
            baseWidth = 150;
    }
    
    // Check if node has a context block and add extra width
    const nodeData = node.node as any;
    if (nodeData.context && nodeData.context.name) {
        // Context block is 50px wide + 10px gap
        baseWidth += 60;
    }
    
    return { width: baseWidth, height };
}

// Helper function to get target node IDs for a given node (for edge building)
function getTargetNodeIds(node: WorkspaceNode): string[] {
    const targetIds: string[] = [];
    
    switch (node.nodeType) {
        case 'trigger':
        case 'receiver':
        case 'call':
            const simpleNode = node.node as any;
            if (simpleNode.then) {
                targetIds.push(simpleNode.then);
            }
            break;
            
        case 'raceCase':
        case 'switchCase':
            const caseNode = node.node as any;
            if (caseNode.then) {
                targetIds.push(caseNode.then);
            }
            break;
        
        case 'random':
            const randomNode = (node as WorkspaceNode<"random">).node;
            targetIds.push(...randomNode.cases);
            break;
        
        case 'sequential':
            const sequentialNode = (node as WorkspaceNode<"sequential">).node;
            targetIds.push(...sequentialNode.then);
            break;
            
        case 'loop':
            const loopNode = (node as WorkspaceNode<"loop">).node;
            if (loopNode.then) targetIds.push(loopNode.then);
            break;
            
        case 'if':
            const ifNode = (node as WorkspaceNode<"if">).node;
            if (ifNode.then) targetIds.push(ifNode.then);
            break;
            
        case 'director':
            const directorNode = (node as WorkspaceNode<"director">).node;
            if (directorNode.then) targetIds.push(directorNode.then);
            break;
            
        case 'script':
            const scriptNode = (node as WorkspaceNode<"script">).node;
            if (scriptNode.then) targetIds.push(scriptNode.then);
            break;
            
        case 'action':
            const actionNode = (node as WorkspaceNode<"action">).node;
            if (actionNode.then) targetIds.push(actionNode.then);
            break;
            
        case 'race':
        case 'switch':
            // Race and switch nodes connect to their case nodes
            const parentNode = node.node as any;
            targetIds.push(...(parentNode.cases || []));
            break;
    }
    
    return targetIds;
}

// Find all nodes reachable from initiator nodes (triggers and receivers)
function findConnectedNodes(
    initiatorIds: string[],
    nodesMap: Map<string, WorkspaceNode>
): Set<string> {
    const visited = new Set<string>();
    const queue = [...initiatorIds];
    
    while (queue.length > 0) {
        const nodeId = queue.shift()!;
        if (visited.has(nodeId)) continue;
        
        visited.add(nodeId);
        const node = nodesMap.get(nodeId);
        if (!node) continue;
        
        // Add target nodes to queue
        const targetIds = getTargetNodeIds(node);
        targetIds.forEach(targetId => {
            if (nodesMap.has(targetId) && !visited.has(targetId)) {
                queue.push(targetId);
            }
        });
    }
    
    return visited;
}

export function getWorkflowLayout(
    nodes: WorkspaceNode[], 
    nodeData: Record<string, WorkflowNodeData>
): Node[] {
    return getDagreLayout(nodes, nodeData);
}

export function getVerticalWorkflowLayout(
    nodes: WorkspaceNode[], 
    nodeData: Record<string, WorkflowNodeData>
): Node[] {
    return getDagreLayout(nodes, nodeData);
}

// Main dagre-based layout function
function getDagreLayout(
    nodes: WorkspaceNode[], 
    nodeData: Record<string, WorkflowNodeData>
): Node[] {
    if (nodes.length === 0) return [];
    
    // Build nodes map for fast lookup
    const nodesMap = new Map<string, WorkspaceNode>();
    nodes.forEach(node => nodesMap.set(node.nodeId, node));
    
    // Find all initiator nodes (triggers and receivers)
    const initiatorNodes = nodes.filter(n => n.nodeType === 'trigger' || n.nodeType === 'receiver');
    const initiatorIds = initiatorNodes.map(n => n.nodeId);
    
    // Find all nodes connected to initiators
    const connectedNodeIds = findConnectedNodes(initiatorIds, nodesMap);
    const connectedNodes = nodes.filter(n => connectedNodeIds.has(n.nodeId));
    const orphanedNodes = nodes.filter(n => !connectedNodeIds.has(n.nodeId));
    
    // Create dagre graph for connected nodes
    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({ 
        rankdir: 'TB', // Top to bottom
        nodesep: 100,  // 100px horizontal spacing between nodes
        ranksep: 100,  // 100px vertical spacing between nodes (layers)
    });
    
    // Add nodes to dagre graph
    connectedNodes.forEach(node => {
        const nodeDataItem = nodeData[node.nodeId];
        if (nodeDataItem) {
            const { width, height } = getNodeDimensions(nodeDataItem.node);
            g.setNode(node.nodeId, { width, height });
        }
    });
    
    // Add edges to dagre graph (only workflow edges, not context block edges)
    connectedNodes.forEach(node => {
        const targetIds = getTargetNodeIds(node);
        targetIds.forEach(targetId => {
            // Only add edge if target is in our graph
            if (nodesMap.has(targetId) && connectedNodeIds.has(targetId)) {
                g.setEdge(node.nodeId, targetId);
            }
        });
    });
    
    // Run dagre layout
    dagre.layout(g);
    
    // Extract positions from dagre graph
    const positionedNodes: Node[] = [];
    
    connectedNodes.forEach(node => {
        const nodeDataItem = nodeData[node.nodeId];
        if (nodeDataItem) {
            const dagreNode = g.node(node.nodeId);
            if (dagreNode) {
                // dagre returns x, y as center points, but ReactFlow expects top-left
                // We also need to account for the fact that we're positioning from center
                positionedNodes.push({
                    id: node.nodeId,
                    type: getNodeType(node.nodeType),
                    position: { 
                        x: dagreNode.x - dagreNode.width / 2, 
                        y: dagreNode.y - dagreNode.height / 2 
                    },
                    data: nodeDataItem
                });
            }
        }
    });
    
    // Handle orphaned nodes - position them to the side
    // First, check if orphaned nodes form disconnected subgraphs
    if (orphanedNodes.length > 0) {
        // Find all disconnected subgraphs among orphaned nodes
        const orphanedMap = new Map<string, WorkspaceNode>();
        orphanedNodes.forEach(node => orphanedMap.set(node.nodeId, node));
        
        const processedOrphaned = new Set<string>();
        const orphanedSubgraphs: WorkspaceNode[][] = [];
        
        orphanedNodes.forEach(node => {
            if (processedOrphaned.has(node.nodeId)) return;
            
            // Find all nodes connected to this orphaned node
            const subgraphNodeIds = findConnectedNodes([node.nodeId], orphanedMap);
            const subgraphNodes = Array.from(subgraphNodeIds)
                .map(id => orphanedMap.get(id))
                .filter((n): n is WorkspaceNode => n !== undefined);
            
            subgraphNodes.forEach(n => processedOrphaned.add(n.nodeId));
            if (subgraphNodes.length > 0) {
                orphanedSubgraphs.push(subgraphNodes);
            }
        });
        
        // Calculate the rightmost x position of the main graph
        let maxX = 0;
        if (positionedNodes.length > 0) {
            positionedNodes.forEach(node => {
                const dagreNode = g.node(node.id);
                if (dagreNode) {
                    // Calculate right edge: position.x + width (since position is top-left)
                    const nodeRight = node.position.x + dagreNode.width;
                    maxX = Math.max(maxX, nodeRight);
                }
            });
        }
        
        let currentXOffset = maxX + 200;
        
        // Layout each orphaned subgraph using dagre
        orphanedSubgraphs.forEach((subgraph) => {
            if (subgraph.length === 0) return;
            
            // Create a dagre graph for this subgraph
            const orphanedGraph = new dagre.graphlib.Graph();
            orphanedGraph.setDefaultEdgeLabel(() => ({}));
            orphanedGraph.setGraph({ 
                rankdir: 'TB',
                nodesep: 100,
                ranksep: 100,
            });
            
            // Add nodes
            subgraph.forEach(node => {
                const nodeDataItem = nodeData[node.nodeId];
                if (nodeDataItem) {
                    const { width, height } = getNodeDimensions(nodeDataItem.node);
                    orphanedGraph.setNode(node.nodeId, { width, height });
                }
            });
            
            // Add edges within this subgraph
            subgraph.forEach(node => {
                const targetIds = getTargetNodeIds(node);
                targetIds.forEach(targetId => {
                    if (orphanedMap.has(targetId)) {
                        orphanedGraph.setEdge(node.nodeId, targetId);
                    }
                });
            });
            
            // Layout this subgraph
            dagre.layout(orphanedGraph);
            
            // Extract positions and offset them to the side
            subgraph.forEach(node => {
                const nodeDataItem = nodeData[node.nodeId];
                if (nodeDataItem) {
                    const dagreNode = orphanedGraph.node(node.nodeId);
                    if (dagreNode) {
                        positionedNodes.push({
                            id: node.nodeId,
                            type: getNodeType(node.nodeType),
                            position: { 
                                x: currentXOffset + dagreNode.x - dagreNode.width / 2,
                                y: dagreNode.y - dagreNode.height / 2
                            },
                            data: nodeDataItem
                        });
                    }
                }
            });
            
            // Update x offset for next subgraph (add width of this subgraph + spacing)
            const subgraphWidth = Math.max(...subgraph.map(node => {
                const nodeDataItem = nodeData[node.nodeId];
                if (!nodeDataItem) return 0;
                const dagreNode = orphanedGraph.node(node.nodeId);
                return dagreNode ? dagreNode.x + dagreNode.width / 2 : 0;
            }), 0);
            currentXOffset += subgraphWidth + 300; // 300px spacing between subgraphs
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
        case 'sequential':
            return 'sequentialNode';
        default:
            return 'custom';
    }
}