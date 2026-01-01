import type { Node, Dimensions } from '@xyflow/react';
import type { WorkflowNode } from '@edit/reducer/types';
import { BODY_INDENT_X, BODY_VERTICAL_GAP } from './utils';
import { WorkflowNodeInfo } from '~/server/workspace/nodes/workflow';

interface WorkflowNodeData {
    workflowId: string;
    node: WorkflowNode;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    openCreateMenu?: (parentNodeId: string, beforeChildId?: string) => void;
    [key: string]: unknown;
}

type DimensionsById = Record<string, Dimensions | undefined>;

function clampMinHeight(height: number | undefined, min = 40): number {
    if (typeof height !== "number" || !Number.isFinite(height)) return min;
    return Math.max(min, height);
}

function hasBodyField(node: WorkflowNode): boolean {
    return WorkflowNodeInfo[node.type].hasBody;
}

function getMinWidth(node: WorkflowNode): number {
    return hasBodyField(node) ? 120 : 20;
}

// Helper function to get target node IDs for a given node (for edge building)
function getTargetNodeIds(node: WorkflowNode): string[] {
    const body = Array.isArray(node.body) ? node.body : [];
    return body.map((c) => c.id);
}

// Find all nodes reachable from initiator nodes (triggers)
function findConnectedNodes(
    initiatorIds: string[],
    nodesMap: Map<string, WorkflowNode>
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
    nodes: WorkflowNode[], 
    nodeData: Record<string, WorkflowNodeData>,
    headPositions?: Record<string, { x: number; y: number }>,
    dimensionsById?: DimensionsById
): Node[] {
    return getIndentedLayout(nodes, nodeData, headPositions, dimensionsById);
}

export function getVerticalWorkflowLayout(
    nodes: WorkflowNode[], 
    nodeData: Record<string, WorkflowNodeData>,
    headPositions?: Record<string, { x: number; y: number }>,
    dimensionsById?: DimensionsById
): Node[] {
    return getIndentedLayout(nodes, nodeData, headPositions, dimensionsById);
}

// Manual layout that indents body lists by INDENT_X and stacks nodes with no vertical gap.
function getIndentedLayout(
    nodes: WorkflowNode[], 
    nodeData: Record<string, WorkflowNodeData>,
    headPositions: Record<string, { x: number; y: number }> = {},
    dimensionsById: DimensionsById = {}
): Node[] {
    if (nodes.length === 0) return [];

    const nodesMap = new Map<string, WorkflowNode>();
    nodes.forEach(node => nodesMap.set(node.id, node));

    const initiatorIds = Object.keys(headPositions);
    const connectedNodeIds = findConnectedNodes(initiatorIds, nodesMap);
    const connectedNodes = nodes.filter(n => connectedNodeIds.has(n.id));

    const positionedNodes: Node[] = [];
    const placed = new Map<string, { bottom: number }>();

    const layoutSubtree = (
        nodeId: string,
        x: number,
        y: number,
        astParentId: string | null,
        headId: string,
        headX: number,
        headY: number,
    ): number => {
        if (placed.has(nodeId)) {
            const existing = placed.get(nodeId)!;
            return existing.bottom + BODY_VERTICAL_GAP;
        }

        const node = nodesMap.get(nodeId);
        const nodeDataItem = nodeData[nodeId];
        if (!node || !nodeDataItem) return y;

        // Source of truth for height: actual DOM measurements coming from React Flow.
        // If not measured yet, fall back to the minimum height so we can render once, then relayout after measuring.
        const measured = dimensionsById[nodeId];
        const height = clampMinHeight(measured?.height, 40);
        const minWidth = getMinWidth(node);

        const nodeInfo = WorkflowNodeInfo[node.type];
        const variant = "variant" in nodeInfo ? nodeInfo.variant : undefined;

        const isHead = nodeId === headId;

        positionedNodes.push({
            id: nodeId,
            type: variant?.type ?? 'workflow',
            className: 'no-pan',
            // Heads are placed in absolute canvas coordinates.
            // Descendants become children of the head (React Flow "subflow" parent/child) and are positioned relative to it.
            position: isHead ? { x, y } : { x: x - headX, y: y - headY },
            parentId: isHead ? undefined : headId,
            style: { minWidth, overflow: "visible" },
            data: { ...nodeDataItem, astParentId, variant }
        });

        let cursorY = y + height + BODY_VERTICAL_GAP;
        const visitChild = (childId: string | undefined, childX: number) => {
            if (childId && connectedNodeIds.has(childId) && nodesMap.has(childId)) {
                cursorY = layoutSubtree(childId, childX, cursorY, nodeId, headId, headX, headY);
            }
        };

        const targetIds = getTargetNodeIds(node);
        targetIds.forEach((targetId) => visitChild(targetId, x + BODY_INDENT_X));

        placed.set(nodeId, { bottom: cursorY - BODY_VERTICAL_GAP });
        return cursorY;
    };

    let currentY = 0;
    initiatorIds.forEach(initiatorId => {
        if (connectedNodeIds.has(initiatorId)) {
            const seed = headPositions[initiatorId];
            const headX = seed?.x ?? 0;
            const headY = seed?.y ?? currentY;
            const nextY = layoutSubtree(initiatorId, headX, headY, null, initiatorId, headX, headY);
            currentY = Math.max(currentY, nextY);
        }
    });

    // place any remaining connected nodes (defensive)
    connectedNodes.forEach(node => {
        if (!placed.has(node.id)) {
            // Defensive: if a connected node wasn't placed, treat it as its own head.
            const headX = 0;
            const headY = currentY;
            currentY = layoutSubtree(node.id, headX, headY, null, node.id, headX, headY);
        }
    });

    return positionedNodes;
}