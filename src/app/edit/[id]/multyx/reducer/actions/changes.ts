import { createNodeHash } from "../changes";
import { EditorState, Group } from "../types";

export function initializeNodeHashes(state: EditorState) {
    const nodeHashes = new Map<string, string>();
    Object.values(state.nodes).forEach(node => {
        const nodeData = JSON.stringify(node);
        const hash = createNodeHash(nodeData);
        nodeHashes.set(node.id, hash);
    });
    
    const groupHashes = new Map<string, string>();
    Object.values(state.groups)
        .filter((group): group is Group => group.type === "group")
        .forEach(group => {
            const groupData = JSON.stringify({
                id: group.id,
                label: group.label,
                headIds: group.headIds,
                headPositions: group.headPositions,
            });
            const hash = createNodeHash(groupData);
            groupHashes.set(group.id, hash);
        });
    
    return {
        ...state,
        nodeHashes,
        groupHashes,
        nodeDeletions: new Set<string>(),
        groupDeletions: new Set<string>(),
        templateImageChanges: new Set<string>(),
    };
}

export function clearChanges(state: EditorState) {
    return {
        ...state,
        changeTracker: {
            nodeDeletions: new Set() as Set<string>,
            hasUnsavedChanges: false,
        },
        nodeDeletions: new Set<string>(),
        groupDeletions: new Set<string>(),
        templateImageChanges: new Set<string>(),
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