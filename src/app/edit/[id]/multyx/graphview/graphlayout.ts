import type { Node, Dimensions } from '@xyflow/react';
import type { WorkspaceNode, WorkspaceCode } from '@edit/reducer/types';

interface WorkflowNodeData {
    node: WorkspaceNode;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    openCreateMenu?: (sourceNodeId: string, targetNodeId?: string, targetField?: "then" | "body") => void;
    [key: string]: unknown;
}

type DimensionsById = Record<string, Dimensions | undefined>;

function clampMinHeight(height: number | undefined, min = 40): number {
    if (typeof height !== "number" || !Number.isFinite(height)) return min;
    return Math.max(min, height);
}

function hasBodyField(node: WorkspaceNode): boolean {
    return typeof node?.node === "object" && node.node !== null && "body" in node.node;
}

function getMinWidth(node: WorkspaceNode): number {
    return hasBodyField(node) ? 140 : 40;
}

// Helper function to get target node IDs for a given node (for edge building)
function getTargetNodeIds(node: WorkspaceNode): string[] {
    const targetIds: string[] = [];
    
    switch (node.nodeType) {
        case 'trigger':
        case 'script':
        case 'action': {
            const simpleNode = node as WorkspaceNode<"trigger" | "script" | "action">;
            const next = (simpleNode.node as { then?: string | undefined }).then;
            if (typeof next === 'string') targetIds.push(next);
            break;
        }
        case 'loop': {
            const loopNode = node as WorkspaceNode<"loop">;
            if (loopNode.node.body) targetIds.push(loopNode.node.body);
            if (loopNode.node.then) targetIds.push(loopNode.node.then);
            break;
        }
        case 'if': {
            const ifNode = node as WorkspaceNode<"if">;
            if (ifNode.node.body) targetIds.push(ifNode.node.body);
            if (ifNode.node.then) targetIds.push(ifNode.node.then);
            break;
        }
    }
    
    return targetIds;
}

// Find all nodes reachable from initiator nodes (triggers)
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
    nodeData: Record<string, WorkflowNodeData>,
    codes?: Record<string, WorkspaceCode>,
    headPositions?: Record<string, { x: number; y: number }>,
    dimensionsById?: DimensionsById
): Node[] {
    return getIndentedLayout(nodes, nodeData, codes, headPositions, dimensionsById);
}

export function getVerticalWorkflowLayout(
    nodes: WorkspaceNode[], 
    nodeData: Record<string, WorkflowNodeData>,
    codes?: Record<string, WorkspaceCode>,
    headPositions?: Record<string, { x: number; y: number }>,
    dimensionsById?: DimensionsById
): Node[] {
    return getIndentedLayout(nodes, nodeData, codes, headPositions, dimensionsById);
}

const INDENT_X = 100;
const VERTICAL_GAP = 20;

// Manual layout that indents body chains by INDENT_X and places "then" below bodies
function getIndentedLayout(
    nodes: WorkspaceNode[], 
    nodeData: Record<string, WorkflowNodeData>,
    codes?: Record<string, WorkspaceCode>,
    headPositions: Record<string, { x: number; y: number }> = {},
    dimensionsById: DimensionsById = {}
): Node[] {
    if (nodes.length === 0) return [];

    const nodesMap = new Map<string, WorkspaceNode>();
    nodes.forEach(node => nodesMap.set(node.nodeId, node));

    // initiators drive reachability (only triggers now)
    const initiatorNodes = nodes.filter(n => n.nodeType === 'trigger');
    const initiatorIds = initiatorNodes.map(n => n.nodeId);
    const connectedNodeIds = findConnectedNodes(initiatorIds, nodesMap);
    const connectedNodes = nodes.filter(n => connectedNodeIds.has(n.nodeId));

    const positionedNodes: Node[] = [];
    const placed = new Map<string, { bottom: number }>();

    const layoutSubtree = (nodeId: string, x: number, y: number): number => {
        if (placed.has(nodeId)) {
            const existing = placed.get(nodeId)!;
            return existing.bottom + VERTICAL_GAP;
        }

        const node = nodesMap.get(nodeId);
        const nodeDataItem = nodeData[nodeId];
        if (!node || !nodeDataItem) return y;

        // Source of truth for height: actual DOM measurements coming from React Flow.
        // If not measured yet, fall back to the minimum height so we can render once, then relayout after measuring.
        const measured = dimensionsById[nodeId];
        const height = clampMinHeight(measured?.height, 40);
        const minWidth = getMinWidth(node);

        positionedNodes.push({
            id: nodeId,
            type: getNodeType(node.nodeType),
            position: { x, y },
            style: { minWidth },
            data: nodeDataItem
        });

        let cursorY = y + height + VERTICAL_GAP;
        const visitChild = (childId: string | undefined, childX: number) => {
            if (childId && connectedNodeIds.has(childId) && nodesMap.has(childId)) {
                cursorY = layoutSubtree(childId, childX, cursorY);
            }
        };

        switch (node.nodeType) {
            case 'loop': {
                const loopNode = node as WorkspaceNode<"loop">;
                visitChild(loopNode.node.body, x + INDENT_X);
                visitChild(loopNode.node.then, x);
                break;
            }
            case 'if': {
                const ifNode = node as WorkspaceNode<"if">;
                visitChild(ifNode.node.body, x + INDENT_X);
                visitChild(ifNode.node.then, x);
                break;
            }
            default: {
                const targetIds = getTargetNodeIds(node);
                targetIds.forEach(targetId => visitChild(targetId, x));
                break;
            }
        }

        placed.set(nodeId, { bottom: cursorY - VERTICAL_GAP });
        return cursorY;
    };

    let currentY = 0;
    initiatorIds.forEach(initiatorId => {
        if (connectedNodeIds.has(initiatorId)) {
            const seed = headPositions[initiatorId];
            const nextY = layoutSubtree(initiatorId, seed?.x ?? 0, seed?.y ?? currentY);
            currentY = Math.max(currentY, nextY);
        }
    });

    // place any remaining connected nodes (defensive)
    connectedNodes.forEach(node => {
        if (!placed.has(node.nodeId)) {
            currentY = layoutSubtree(node.nodeId, 0, currentY);
        }
    });

    return positionedNodes;
}

// Map node types to ReactFlow node component types
function getNodeType(nodeType: string): string {
    switch (nodeType) {
        case 'trigger':
            return 'triggerNode';
        case 'loop':
            return 'loopNode';
        case 'if':
            return 'ifNode';
        case 'script':
            return 'scriptNode';
        case 'action':
            return 'actionNode';
        default:
            return 'custom';
    }
}
