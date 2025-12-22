import type { api } from "~/trpc/react";
import { createNodeHash } from "../changes";
import { type Group, type WorkspaceNode, WorkspaceNodeSchema, WorkspaceNodeTypeList, WorkspaceGroupSchema } from "../types";
import type { EditorDispatchState } from "../useeditor";

type SaveChangesMutation = ReturnType<typeof api.workspace.saveChanges.useMutation>["mutateAsync"];
export async function saveChanges(saveChangesMutation: SaveChangesMutation, state: EditorDispatchState) {
    // Calculate which nodes have changed
    const changedNodes: WorkspaceNode[] = [];
    const currentHashes = new Map<string, string>();
    
    // Create current hashes
    Object.values(state.nodes).forEach(node => {
        if (!node) return;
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
    
    const invalidNodes = changedNodes.filter((n) => {
        const validation = WorkspaceNodeSchema.safeParse(n);
        if (!validation.success) {
            console.log(n, validation);
            console.error(`Validation failed for node ${n.id} (${n.nodeType}):`, validation.error.format());
            return true;
        }
        return false;
    });

    if (invalidNodes.length > 0) {
        const types = Array.from(new Set(invalidNodes.map((n) => n.nodeType ?? "unknown")));
        state.dispatch.error(`Cannot save: invalid node types or data: ${types.join(", ")}`);
        return;
    }

    const invalidGroups = groups.filter((g) => {
        const validation = WorkspaceGroupSchema.safeParse(g);
        if (!validation.success) {
            console.error(`Validation failed for group ${g.id} (${g.label}):`, validation.error.format());
            return true;
        }
        return false;
    });

    if (invalidGroups.length > 0) {
        state.dispatch.error(`Cannot save: invalid group data detected`);
        return;
    }

    if (changedNodes.length === 0 && deletions.length === 0 && !groupsChanged) {
        return; // Nothing to save
    }
    
    try {
        const result = await saveChangesMutation({
            workspaceId: state.gameId,
            additions: changedNodes,
            deletions: deletions,
            groups: groups,
        });

        if (result.success) {
            // Upload pending images if we received URLs for them
            if (result.objectImageUrls) {
                const uploads = Object.entries(result.objectImageUrls).map(async ([nodeId, putUrl]) => {
                    const blob = state.pendingObjectImages[nodeId];
                    if (!blob) {
                        console.warn(`No pending image found for node ${nodeId} despite receiving a PUT URL`);
                        return;
                    }

                    return fetch(putUrl, {
                        method: "PUT",
                        body: blob,
                        headers: { "Content-Type": "image/png" }
                    });
                });
                await Promise.all(uploads);
                state.dispatch.clearPendingObjectImages();
            }

            // Update node hashes
            state.dispatch.initializeNodeHashes();
            state.dispatch.markSaved();
            state.dispatch.success("Changes saved successfully");
        } else {
            throw new Error(result.errors?.join(', ') ?? 'Failed to save changes');
        }
    } catch (e: any) {
        console.error("Save failed:", e);
        const message = e.message || "Failed to save changes";
        state.dispatch.error(message);
    }
}