import type { EditorState, RecursivePartial, WorkspaceNode, WorkspaceNodeType, BasisNodeType } from "../types";

import { addDeletion } from "@edit/reducer/changes";
import { containsWorkflowNode, deleteAndSplice, findWorkflowNode } from "@edit/workflow/ast";
import { EditorDispatchState } from "@edit/reducer/useeditor";
import { createBasisNode as generateBasisNode } from "../generate";

export function createBasisNode(state: EditorState, nodeType: BasisNodeType, nodeName: string, nodeId?: string) {
    const { node } = generateBasisNode(nodeType, nodeName, state.gameId, nodeId);
    if (!node) return state;

    return {
        ...state,
        nodes: {
            ...state.nodes,
            [node.id]: node,
        },
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

// Copy all leaf properties from `from` into `into` (mutating `into`).
// - Objects merge recursively
// - Arrays replace atomically (index-merge breaks deletes/reorders)
type RecursiveValue =
    | string
    | number
    | boolean
    | null
    | undefined
    | RecursiveObject
    | RecursiveValue[];
type RecursiveObject = { [key: string]: RecursiveValue };

function recurseUpdate(into: RecursiveObject, from: RecursiveObject) {
    for (const key in from) {
        const nextVal = from[key];

        // Arrays must be treated as atomic values. Merging arrays index-by-index breaks deletes/reorders.
        if (Array.isArray(nextVal)) {
            into[key] = nextVal;
            continue;
        }

        if (typeof nextVal === "object" && nextVal !== null && nextVal !== undefined) {
            const cur = into[key];
            if (cur === null || cur === undefined || typeof cur !== "object" || Array.isArray(cur)) {
                into[key] = {};
            }
            recurseUpdate(into[key] as RecursiveObject, nextVal as RecursiveObject);
        } else if (Object.prototype.hasOwnProperty.call(from, key)) {
            if (nextVal === undefined) {
                delete into[key];
            } else {
                into[key] = nextVal;
            }
        }
    }
}

export function updateNode<T extends WorkspaceNodeType>(
    state: EditorState,
    nodeId: string,
    node: RecursivePartial<WorkspaceNode<T>>,
) {
    const toUpdate = state.nodes[nodeId];
    if (!toUpdate) {
        // Not a workspace node id; attempt to "touch" an AST node inside a workflow head.
        // This is important because many workflow parameter edits mutate the AST in-place.
        const workflowHeads = Object.values(state.nodes).filter(
            (n): n is WorkspaceNode<"workflow"> => n?.nodeType === "workflow",
        );
        const head = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
        if (!head) return state;

        // Apply update to the AST node if found
        const loc = findWorkflowNode(head, nodeId);
        if (loc) {
            recurseUpdate(loc.node as RecursiveObject, node as RecursiveObject);
        }

        const next: EditorState = {
            ...state,
            nodes: { ...state.nodes, [head.id]: { ...head } },
            changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
        };
        return next;
    }

    recurseUpdate(toUpdate as RecursiveObject, node as RecursiveObject);

    // Create a new nodes object and clone the updated node so React detects the change
    const nextNodes = { 
        ...state.nodes,
        [nodeId]: { ...toUpdate } as WorkspaceNode
    };

    const next: EditorState = {
        ...state,
        nodes: nextNodes,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };

    return next;
}

export function updateNodeName(state: EditorState, nodeId: string, nodeName: string) {
    const node = state.nodes[nodeId];
    if (!node) return state;

    // Basis nodes store their display name inside `node.node.name`.
    // Workflow nodes don't have a name (they are identified by `type`/id).
    const updatedNode =
        node.nodeType === "workflow"
            ? node
            : { ...node, node: { ...node.node, name: nodeName } };

    return {
        ...state,
        nodes: {
            ...state.nodes,
            [nodeId]: updatedNode,
        }
    } as EditorState;
}

export function deleteNode(state: EditorDispatchState, nodeId: string) {
    const nodeToDelete = state.nodes[nodeId];
    if (!nodeToDelete) {
        // Not a workspace node id; attempt to delete an AST node inside a workflow head.
        const workflowHeads = Object.values(state.nodes).filter(
            (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
        );
        for (const head of workflowHeads) {
            const ok = deleteAndSplice(head, nodeId);
            if (!ok) continue;

            // AST mutated in place; shallow-clone the head entry to trigger rerender/hash change.
            const next: EditorDispatchState = {
                ...state,
                nodes: { ...state.nodes, [head.id]: { ...head } },
                currentNode: head,
                activeComponentId: head.id,
                changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
            };
            return next;
        }
        return state;
    }

    const updatedNodes = { ...state.nodes };
    delete updatedNodes[nodeId];

    // Initialize tracking variables early
    const updatedChangeTracker = addDeletion(state.changeTracker, nodeId);
    const updatedNodeDeletions = new Set(state.nodeDeletions);
    updatedNodeDeletions.add(nodeId);

    // Clear currentNode if it was the deleted node
    let updatedCurrentNode = state.currentNode;
    if (state.currentNode?.id === nodeId) {
        updatedCurrentNode = undefined;
    }

    // Handle workflow initiator deletion
    let updatedGroups = state.groups;
    let updatedActiveGroup = state.activeGroup;
    let updatedPinnedGroupIds = state.pinnedGroupIds ?? [];

    if (nodeToDelete.nodeType === "workflow") {
        // Remove this workflow head from any group tabs that reference it.
        const nextGroups: typeof state.groups = { ...state.groups };
        for (const [groupId, group] of Object.entries(state.groups)) {
            if (!group) continue;
            if (!group.headIds?.includes(nodeId)) continue;

            const nextHeadIds = group.headIds.filter((id: string) => id !== nodeId);
            const nextHeadPositions = { ...group.headPositions };
            delete nextHeadPositions[nodeId];

            nextGroups[groupId] = { ...group, headIds: nextHeadIds, headPositions: nextHeadPositions };
        }

        updatedGroups = nextGroups;
        if (!updatedGroups[updatedActiveGroup]) {
            updatedActiveGroup = Object.keys(updatedGroups)[0] ?? updatedActiveGroup;
        }
        updatedPinnedGroupIds = updatedPinnedGroupIds.filter((id) => id in updatedGroups);
    }

    return {
        ...state,
        nodes: updatedNodes,
        currentNode: updatedCurrentNode,
        changeTracker: updatedChangeTracker,
        nodeDeletions: updatedNodeDeletions,
        groups: updatedGroups,
        activeGroup: updatedActiveGroup,
        pinnedGroupIds: updatedPinnedGroupIds,
    };
}