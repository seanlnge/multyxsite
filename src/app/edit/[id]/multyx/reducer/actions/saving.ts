import type { api } from "~/trpc/react";
import { createNodeHash } from "../changes";
import { type Group, type WorkspaceNode, WorkspaceNodeSchema, WorkspaceGroupSchema } from "../types";
import type { EditorDispatchState } from "../useeditor";

type SaveChangesMutation = ReturnType<typeof api.workspace.saveChanges.useMutation>["mutateAsync"];
export async function saveChanges(saveChangesMutation: SaveChangesMutation, state: EditorDispatchState) {
    // Calculate which nodes have changed
    const changedNodes: WorkspaceNode[] = [];
    const currentHashes = new Map<string, string>();

    const workflowHeadIds = new Set<string>();
    Object.values(state.groups).forEach((group) => {
        if (group?.type !== "group") return;
        group.headIds.forEach((id) => workflowHeadIds.add(id));
    });

    const isWorkflowHeadInGroup = (node: WorkspaceNode) => {
        if (node.nodeType !== "workflow") return true;
        return workflowHeadIds.has(node.id);
    };
    
    // Create current hashes
    Object.values(state.nodes).forEach(node => {
        if (!node) return;
        if (!isWorkflowHeadInGroup(node)) return;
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
    const deletions = new Set<string>(state.nodeDeletions);
    state.nodeHashes.forEach((hash, nodeId) => {
        if (!state.nodes[nodeId]) {
            deletions.add(nodeId);
        }
    });

    Object.values(state.nodes).forEach((node) => {
        if (!node) return;
        if (node.nodeType !== "workflow") return;
        if (workflowHeadIds.has(node.id)) return;
        deletions.add(node.id);
    });
    
    const changedGroups: Group[] = [];
    Object.values(state.groups).forEach(group => {
        if (group?.type !== "group") return;
        
        const groupData = JSON.stringify({
            id: group.id,
            label: group.label,
            headIds: group.headIds,
            headPositions: group.headPositions,
        });
        const hash = createNodeHash(groupData);
        
        const originalHash = state.groupHashes.get(group.id);
        if (!originalHash || originalHash !== hash) {
            changedGroups.push(group);
        }
    });

    const groupDeletions = Array.from(state.groupDeletions);
    const entityImageChanges = Array.from(state.entityImageChanges);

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

    const invalidGroups = changedGroups.filter((g) => {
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

    const deletionList = Array.from(deletions);
    if (changedNodes.length === 0 && deletionList.length === 0 && changedGroups.length === 0 && groupDeletions.length === 0 && entityImageChanges.length === 0) {
        return; // Nothing to save
    }
    
    try {
        const result = await saveChangesMutation({
            workspaceId: state.gameId,
            additions: changedNodes,
            deletions: deletionList,
            groupAdditions: changedGroups,
            groupDeletions: groupDeletions,
            entityImageChanges: entityImageChanges,
        });

        if (result.success) {
            // Upload pending images if we received URLs for them
            if (result.entityImageUrls) {
                const uploads = Object.entries(result.entityImageUrls).map(async ([nodeId, putUrl]) => {
                    const blob = state.pendingEntityImages[nodeId];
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
                state.dispatch.clearPendingEntityImages();
            }

            // Update node hashes
            state.dispatch.initializeNodeHashes();
            state.dispatch.markSaved();
            state.dispatch.success("Changes saved successfully");
        } else {
            throw new Error(result.errors?.join(', ') ?? 'Failed to save changes');
        }
    } catch (e: unknown) {
        if (e instanceof Error) {
            console.error("Save failed:", e);
            const message = e.message ?? "Failed to save changes";
            state.dispatch.error(message);
        }
    }
}