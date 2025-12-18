import { createNodeHash } from "../changes";
import { type EditorDispatchState } from "../useeditor";
import { EditorState, Group, WorkspaceNode } from "../types";
import { api } from "~/trpc/react";
import { UseMutateAsyncFunction } from "@tanstack/react-query";


export function initializeNodeHashes(state: EditorState) {
    const nodeHashes = new Map<string, string>();
    Object.values(state.nodes).forEach(node => {
        const nodeData = JSON.stringify(node);
        const hash = createNodeHash(nodeData);
        nodeHashes.set(node.id, hash);
    });
    const groups = Object.values(state.groups)
        .filter((group): group is Group => group.type === "group")
        .map(group => ({
            id: group.id,
            label: group.label,
            headIds: group.headIds,
            headPositions: group.headPositions,
        }));
    const groupHash = createNodeHash(JSON.stringify(groups));
    
    return {
        ...state,
        nodeHashes,
        groupHash,
    };
}

export function clearChanges(state: EditorState) {
    return {
        ...state,
        changeTracker: {
            nodeDeletions: new Set() as Set<string>,
            hasUnsavedChanges: false,
        },
    };
}

export function markSaved(state: EditorState) {
    return {
        ...state,
        changeTracker: {
            ...state.changeTracker,
            hasUnsavedChanges: false,
        },
    };
}