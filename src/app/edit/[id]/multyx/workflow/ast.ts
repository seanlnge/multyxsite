/**
 * Workflow AST utilities
 * 
 * This module provides utilities for working with the workflow AST.
 * It is used to create, modify, and delete workflow nodes.
 * It is also used to find and locate workflow nodes in the AST.
 * It is also used to check if a node is contained in the AST.
 * It is also used to find a node in the AST.
 * It is also used to delete a node in the AST.
 * It is also used to insert a node in the AST.
 * thanks cursor
 */

import type { EditorState, WorkflowNode, WorkspaceNode } from "@edit/reducer/types";

export type WorkflowNodeLocation = {
    node: WorkflowNode;
    parent: WorkflowNode | null;
    parentIndex: number | null;
};

export function findDescribeNode(
    nodes: EditorState["nodes"],
    scopeNodeId: string,
    describeNodeId: string,
): WorkflowNode | null {
    // 1. Check if the describeNodeId is a global workflow head
    const globalNode = nodes[describeNodeId];
    if (globalNode?.nodeType === "workflow" && globalNode.type === "describe") {
        return globalNode;
    }

    // 2. Find the head that contains scopeNodeId to search locally
    const heads = Object.values(nodes).filter((n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow");
    const head = heads.find(h => containsWorkflowNode(h, scopeNodeId));
    if (!head) return null;

    // 3. Search for the describe node within the AST of the head
    const loc = findWorkflowNode(head, scopeNodeId);
    if (!loc) return null;

    // Search upwards through parents and their preceding siblings
    let current: WorkflowNodeLocation | null = loc;
    while (current) {
        const { parent, parentIndex } = current;
        if (!parent) break;

        // Check preceding siblings in the parent's body
        for (let i = (parentIndex ?? 0) - 1; i >= 0; i--) {
            const sibling = parent.body[i];
            if (sibling?.id === describeNodeId && sibling.type === "describe") {
                return sibling;
            }
            // Also check if any sibling contains it (nested)
            const nested = findWorkflowNode(sibling, describeNodeId);
            if (nested?.node.type === "describe") return nested.node;
        }

        // Check the parent itself
        if (parent.id === describeNodeId && parent.type === "describe") {
            return parent;
        }

        // Move up to the next parent
        current = findWorkflowNode(head, parent.id);
    }

    return null;
}

export function containsWorkflowNode(root: WorkflowNode | undefined, targetId: string): boolean {
    if (!root) return false;
    if (root.id === targetId) return true;
    for (const child of root.body) {
        if (containsWorkflowNode(child, targetId)) return true;
    }
    return false;
}

export function findWorkflowNode(root: WorkflowNode | undefined, targetId: string): WorkflowNodeLocation | null {
    if (!root) return null;
    const stack: Array<{ node: WorkflowNode; parent: WorkflowNode | null; parentIndex: number | null }> = [
        { node: root, parent: null, parentIndex: null },
    ];

    while (stack.length > 0) {
        const cur = stack.pop()!;
        if (cur.node.id === targetId) return { node: cur.node, parent: cur.parent, parentIndex: cur.parentIndex };

        // Traverse children (reverse so natural order is visited first in a stack).
        const body = cur.node.body ?? [];
        for (let i = body.length - 1; i >= 0; i--) {
            const child = body[i];
            if (!child) continue;
            stack.push({ node: child, parent: cur.node, parentIndex: i });
        }
    }

    return null;
}

export function detachWorkflowNode(root: WorkflowNode, targetId: string): WorkflowNode | null {
    const loc = findWorkflowNode(root, targetId);
    if (!loc) return null;
    if (!loc.parent || loc.parentIndex === null) return null; // can't detach root
    const removed = loc.parent.body.splice(loc.parentIndex, 1)[0];
    return removed ?? null;
}

/**
 * Append a new child node to a parent's `body[]`.
 */
export function insertBeforeChild(root: WorkflowNode, parentId: string, newNode: WorkflowNode): boolean {
    const loc = findWorkflowNode(root, parentId);
    if (!loc) return false;
    loc.node.body.push(newNode);
    return true;
}

/**
 * Insert a new child node in a parent's `body[]` immediately before an existing child.
 */
export function insertBetween(root: WorkflowNode, parentId: string, targetChildId: string, newNode: WorkflowNode): boolean {
    const parentLoc = findWorkflowNode(root, parentId);
    if (!parentLoc) return false;

    const idx = parentLoc.node.body.findIndex((c) => c.id === targetChildId);
    if (idx < 0) return false;

    parentLoc.node.body.splice(idx, 0, newNode);
    return true;
}

export function moveSubtree(
    root: WorkflowNode,
    targetId: string,
    newParentId: string,
    beforeChildId?: string,
): boolean {
    // Prevent cycles: don't move an ancestor under its descendant.
    const targetLoc = findWorkflowNode(root, targetId);
    const parentLoc = findWorkflowNode(root, newParentId);
    if (!targetLoc || !parentLoc) return false;
    if (containsWorkflowNode(targetLoc.node, newParentId)) return false;

    const detached = detachWorkflowNode(root, targetId);
    if (!detached) return false;

    const insertIdx =
        typeof beforeChildId === "string"
            ? parentLoc.node.body.findIndex((c) => c.id === beforeChildId)
            : -1;
    if (insertIdx >= 0) {
        parentLoc.node.body.splice(insertIdx, 0, detached);
    } else {
        parentLoc.node.body.push(detached);
    }
    return true;
}

/**
 * Delete a node in the AST by splicing its `body[]` into the parent at the same index.
 * Returns false if the node is not found or is the root.
 */
export function deleteAndSplice(root: WorkflowNode, targetId: string): boolean {
    const loc = findWorkflowNode(root, targetId);
    if (!loc) return false;
    if (!loc.parent || loc.parentIndex === null) return false; // can't delete root here
    loc.parent.body.splice(loc.parentIndex, 1, ...loc.node.body);
    return true;
}

/**
 * Delete a node and its entire subtree from the AST.
 * Returns false if the node is not found or is the root.
 */
export function deleteSubtree(root: WorkflowNode, targetId: string): boolean {
    const loc = findWorkflowNode(root, targetId);
    if (!loc) return false;
    if (!loc.parent || loc.parentIndex === null) return false; // can't delete root here
    loc.parent.body.splice(loc.parentIndex, 1);
    return true;
}


