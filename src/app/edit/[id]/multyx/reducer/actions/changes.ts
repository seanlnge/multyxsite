import { createNodeHash } from "../changes";
import { type EditorDispatchState } from "../useeditor";
import { EditorState, Group, WorkspaceNode } from "../types";
import { api } from "~/trpc/react";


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

export async function saveChanges(state: EditorDispatchState) {
    const saveChangesMutation = api.workspace.saveChanges.useMutation().mutateAsync;

    // Calculate which nodes have changed
    const changedNodes: WorkspaceNode[] = [];
    const currentHashes = new Map<string, string>();
    
    // Create current hashes
    Object.values(state.nodes).forEach(node => {
        const nodeData = JSON.stringify(node);
        const hash = createNodeHash(nodeData);
        currentHashes.set(node.id, hash);
        
        // Check if node has changed
        const originalHash = state.nodeHashes.get(node.id);
        if(!originalHash || originalHash !== hash) {
            changedNodes.push(node);
        }
    });
    
    // Get deletions (nodes that were in original hashes but not in current nodes)
    const deletions: string[] = [];
    state.nodeHashes.forEach((hash, nodeId) => {
        if (!state.nodes[nodeId]) {
            deletions.push(nodeId);
        }
    });
    
    const groups = Object.values(state.groups)
        .filter((group): group is Group => group.type === "group")
        .map(group => ({
            id: group.id,
            label: group.label,
            headIds: group.headIds,
            headPositions: group.headPositions,
        }));
    const currentGroupHash = createNodeHash(JSON.stringify(groups));
    const groupsChanged = !state.groupHash || state.groupHash !== currentGroupHash;
    
    const allowedNodeTypes = new Set([
        "team",
        "object",
        "player",
        "workflow",
    ]);
    const invalidNodes = changedNodes.filter((n) => !allowedNodeTypes.has(n.nodeType));
    if (invalidNodes.length > 0) {
        console.error("Invalid node types detected while saving:", invalidNodes.map((n) => ({ id: n.id, nodeType: n.nodeType })));
        state.dispatch.error(`Cannot save: invalid node types ${invalidNodes.map((n) => n.nodeType).join(", ")}`);
        return;
    }

    if (changedNodes.length === 0 && deletions.length === 0 && !groupsChanged) {
        return; // Nothing to save
    }
    
    try {
        const result = await saveChangesMutation({
            workspaceId: state.gameId,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment
            additions: changedNodes as any,
            deletions: deletions,
            groups: groups,
        });

        if (result.success) {
            // Update node hashes
            state.dispatch.initializeNodeHashes();
            state.dispatch.markSaved();
            state.dispatch.success("Changes saved successfully");
        } else {
            throw new Error(result.errors?.join(', ') ?? 'Failed to save changes');
        }
    } catch {
        state.dispatch.error("Failed to save changes");
    }
}