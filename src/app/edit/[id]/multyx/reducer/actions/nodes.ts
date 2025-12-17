import type { BasisNodeType, EditorState, RecursivePartial, WorkspaceNode, WorkspaceNodeType } from "../types";

import { addDeletion } from "../changes";
import { createBasisNode as createBasisNodeImpl } from "../generate";
import { deleteAndSplice } from "../../workflow/ast";
import { EditorDispatchState } from "../useeditor";

export function openNode(state: EditorState, nodeId?: string) {
    const node = nodeId ? state.nodes[nodeId] : state.nodes[Object.keys(state.nodes)[0] ?? ""];

    if (!node) return { ...state, error: "No nodes found" };

    return {
        ...state,
        currentNode: node,
        activeComponentId: nodeId ?? (node as any).id,
    };
}

export function closeNode(state: EditorState, nodeId: string) {
    if (!state.nodes[nodeId]) return state;

    // Clear currentNode if it was the closed node
    let updatedCurrentNode = state.currentNode;
    if ((state.currentNode as any)?.id === nodeId) {
        updatedCurrentNode = undefined;
    }

    return {
        ...state,
        currentNode: updatedCurrentNode,
    };
}

export function createBasisNodeAction(state: EditorState, nodeType: BasisNodeType, nodeName: string, nodeId?: string) {
    const { node } = createBasisNodeImpl(nodeType, nodeName, state.gameId, nodeId);
    if (!node) return state;

    return {
        ...state,
        nodes: { ...state.nodes, [node.id]: node as WorkspaceNode },
        currentNode: node as WorkspaceNode,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

// Preserve legacy name used in the old editor API (`createBasisNode`)
export const createBasisNode = createBasisNodeAction;

export function updateNode<T extends WorkspaceNodeType>(
    state: EditorState,
    nodeId: string,
    node: RecursivePartial<WorkspaceNode<T>>,
) {
    const toUpdate = state.nodes[nodeId];
    if (!toUpdate) return state;

    // Copy all leaf properties from node to toUpdate
    type RecursiveRecord = { [key: string]: RecursiveRecord | string | number | boolean | undefined };
    function recurseUpdate(into: RecursiveRecord, from: RecursiveRecord) {
        for (const key in from) {
            if (typeof from[key] === "object" && from[key] !== null && from[key] !== undefined) {
                into[key] ??= {};
                recurseUpdate(into[key] as RecursiveRecord, from[key] as RecursiveRecord);
            } else if (Object.prototype.hasOwnProperty.call(from, key)) {
                // Update the property even if it's undefined (for deletions)
                into[key] = from[key];
            }
        }
    }
    recurseUpdate(toUpdate as RecursiveRecord, node as RecursiveRecord);

    // Create a new nodes object so React detects the change
    return { ...state, nodes: { ...state.nodes }, changeTracker: { ...state.changeTracker, hasUnsavedChanges: true } };
}

export function updateNodeName(state: EditorState, nodeId: string, nodeName: string) {
    const node = state.nodes[nodeId];
    if (!node) return state;

    // Basis nodes store their display name inside `node.name`.
    // Workflow nodes don't have a name (they are identified by `type`/id).
    const updatedNode =
        (node as any).nodeType === "workflow"
            ? node
            : ({ ...node, name: nodeName });

    return {
        ...state,
        nodes: {
            ...state.nodes,
            [nodeId]: updatedNode,
        },
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

export function deleteNode(state: EditorDispatchState, nodeId: string) {
    const nodeToDelete = state.nodes[nodeId];
    if (!nodeToDelete) {
        // Not a workspace node id; attempt to delete an AST node inside a workflow head.
        const workflowHeads = Object.values(state.nodes).filter(
            (n): n is WorkspaceNode<"workflow"> => (n as any).nodeType === "workflow",
        );
        for (const head of workflowHeads) {
            const ok = deleteAndSplice(head as any, nodeId);
            if (!ok) continue;

            // AST mutated in place; shallow-clone the head entry to trigger rerender/hash change.
            return {
                ...state,
                nodes: { ...state.nodes, [(head as any).id]: { ...(head as any) } as WorkspaceNode },
                currentNode: head,
                activeComponentId: (head as any).id,
            };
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
    if ((state.currentNode as any)?.id === nodeId) {
        updatedCurrentNode = undefined;
    }

    // Handle workflow initiator deletion
    let updatedGroups = state.groups;
    let updatedActiveGroup = state.activeGroup;
    let updatedPinnedGroupIds = state.pinnedGroupIds ?? [];

    if ((nodeToDelete as any).nodeType === "workflow") {
        // Remove this workflow head from any group tabs that reference it.
        const nextGroups: typeof state.groups = { ...state.groups };
        for (const [groupId, group] of Object.entries(state.groups)) {
            if (!group || (group as any).type !== "group") continue;
            if (!(group as any).headIds?.includes(nodeId)) continue;

            const nextHeadIds = (group as any).headIds.filter((id: string) => id !== nodeId);
            const nextHeadPositions = { ...(group as any).headPositions };
            delete (nextHeadPositions as any)[nodeId];

            nextGroups[groupId] = { ...(group as any), headIds: nextHeadIds, headPositions: nextHeadPositions } as any;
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

// Preserve legacy name used in the old editor API (`delete`).
// NOTE: `delete` is a JS keyword, so we alias it at the export site in `actions/index.ts`.
export const delete_ = deleteNode;

