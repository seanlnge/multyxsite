import { randomUUID } from "../../utils";
import type { EditorState, Group } from "../types";
import { addDeletion } from "../changes";

export function setActiveGroup(state: EditorState, groupId: string) {
    const group = state.groups[groupId];

    let nextCurrentNode = state.currentNode;
    let nextActiveComponentId = state.activeComponentId;

    if (group?.type === "group") {
        const headId = group.headIds[0];
        nextCurrentNode = headId ? state.nodes[headId] : undefined;
        nextActiveComponentId = headId;
    } else if (group?.type === "display") {
        nextCurrentNode = state.nodes[group.id];
        nextActiveComponentId = group.id;
    }

    return {
        ...state,
        activeGroup: groupId,
        currentNode: nextCurrentNode,
        activeComponentId: nextActiveComponentId,
    };
}

export function togglePinGroup(state: EditorState, groupId: string) {
    const group = state.groups[groupId];
    if (!group) return state;
    const current = state.pinnedGroupIds ?? [];
    const isPinned = current.includes(groupId);
    const pinnedGroupIds = isPinned ? current.filter((x) => x !== groupId) : [...current, groupId];
    return { ...state, pinnedGroupIds };
}

export function deleteGroup(state: EditorState, groupId: string) {
    const group = state.groups[groupId];
    if (!group) return state;

    const removedHeadIds = group.headIds;
    const pinnedGroupIds = (state.pinnedGroupIds ?? []).filter((x) => x !== groupId);
    const updatedGroups = { ...state.groups };
    delete updatedGroups[groupId];
    const remainingGroupIds = Object.keys(updatedGroups);
    const activeGroup =
        state.activeGroup === groupId ? (remainingGroupIds[0] ?? state.activeGroup) : state.activeGroup;

    const headsStillReferenced = new Set<string>();
    Object.values(updatedGroups).forEach((remainingGroup) => {
        if (remainingGroup?.type !== "group") return;
        remainingGroup.headIds.forEach((headId) => headsStillReferenced.add(headId));
    });

    let nextNodes = state.nodes;
    let nextNodeDeletions = state.nodeDeletions;
    let nextChangeTracker = state.changeTracker;
    let nextCurrentNode = state.currentNode;
    let nextActiveComponentId = state.activeComponentId;

    removedHeadIds.forEach((headId) => {
        if (headsStillReferenced.has(headId)) return;
        const node = state.nodes[headId];
        if (node?.nodeType !== "workflow") return;

        if (nextNodes === state.nodes) nextNodes = { ...state.nodes };
        delete nextNodes[headId];

        if (nextNodeDeletions === state.nodeDeletions) {
            nextNodeDeletions = new Set(state.nodeDeletions);
        }
        nextNodeDeletions.add(headId);
        nextChangeTracker = addDeletion(nextChangeTracker, headId);

        if (nextCurrentNode?.id === headId) {
            nextCurrentNode = undefined;
        }
        if (nextActiveComponentId === headId) {
            nextActiveComponentId = undefined;
        }
    });

    return {
        ...state,
        groups: updatedGroups,
        pinnedGroupIds,
        activeGroup,
        nodes: nextNodes,
        nodeDeletions: nextNodeDeletions,
        currentNode: nextCurrentNode,
        activeComponentId: nextActiveComponentId,
        groupDeletions: new Set(state.groupDeletions).add(groupId),
        changeTracker: {
            ...nextChangeTracker,
            hasUnsavedChanges: true,
        },
    };
}

export function createGroup(state: EditorState, label?: string) {
    const id = randomUUID();
    const newGroup: Group = {
        id,
        label: label ?? "Group",
        type: "group",
        headIds: [],
        headPositions: {},
    };
    return {
        ...state,
        groups: { ...state.groups, [id]: newGroup },
        activeGroup: id,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

export function addHeadToGroup(state: EditorState, groupId: string, headId: string) {
    const group = state.groups[groupId];
    if (!group) return state;
    if (group.headIds.includes(headId)) return state;
    const updatedGroup: Group = {
        ...group,
        headIds: [...group.headIds, headId],
        headPositions: {
            ...group.headPositions,
            [headId]: group.headPositions[headId] ?? { x: 0, y: 0 },
        },
    };
    return {
        ...state,
        groups: { ...state.groups, [groupId]: updatedGroup },
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

export function removeHeadFromGroup(state: EditorState, groupId: string, headId: string) {
    const group = state.groups[groupId];
    if (!group) return state;
    const nextHeadIds = group.headIds.filter(id => id !== headId);
    const { [headId]: _removed, ...restPositions } = group.headPositions;
    void _removed;
    
    const updatedGroup: Group = { ...group, headIds: nextHeadIds, headPositions: restPositions };
    const nextGroups: Record<string, Group> = { ...state.groups, [groupId]: updatedGroup };
    let nextPinned = state.pinnedGroupIds?.filter((x) => x !== groupId) ?? [];
    let nextActive = state.activeGroup;
    const groupDeletions = new Set(state.groupDeletions);

    if (nextHeadIds.length === 0) {
        delete nextGroups[groupId];
        const remainingGroupIds = Object.keys(nextGroups);
        nextActive = state.activeGroup === groupId ? (remainingGroupIds[0] ?? state.activeGroup) : state.activeGroup;
        nextPinned = nextPinned.filter((x) => x !== groupId);
        groupDeletions.add(groupId);
    }

    const headStillReferenced = Object.values(nextGroups).some(
        (remainingGroup) => remainingGroup?.type === "group" && remainingGroup.headIds.includes(headId),
    );

    let nextNodes = state.nodes;
    let nextNodeDeletions = state.nodeDeletions;
    let nextChangeTracker = state.changeTracker;
    let nextCurrentNode = state.currentNode;
    let nextActiveComponentId = state.activeComponentId;

    if (!headStillReferenced) {
        const node = state.nodes[headId];
        if (node?.nodeType === "workflow") {
            nextNodes = { ...state.nodes };
            delete nextNodes[headId];
            nextNodeDeletions = new Set(state.nodeDeletions);
            nextNodeDeletions.add(headId);
            nextChangeTracker = addDeletion(state.changeTracker, headId);

            if (nextCurrentNode?.id === headId) {
                nextCurrentNode = undefined;
            }
            if (nextActiveComponentId === headId) {
                nextActiveComponentId = undefined;
            }
        }
    }

    return {
        ...state,
        groups: nextGroups,
        pinnedGroupIds: nextPinned,
        activeGroup: nextActive,
        groupDeletions,
        nodes: nextNodes,
        nodeDeletions: nextNodeDeletions,
        currentNode: nextCurrentNode,
        activeComponentId: nextActiveComponentId,
        changeTracker: { ...nextChangeTracker, hasUnsavedChanges: true },
    };
}

export function updateHeadPosition(state: EditorState, groupId: string, headId: string, x: number, y: number) {
    const group = state.groups[groupId];
    if (!group) return state;
    const updatedGroup: Group = {
        ...group,
        headPositions: { ...group.headPositions, [headId]: { x, y } },
    };
    return {
        ...state,
        groups: { ...state.groups, [groupId]: updatedGroup },
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

export function renameGroup(state: EditorState, groupId: string, label: string) {
    const group = state.groups[groupId];
    if (!group) return state;
    const updatedGroup: Group = { ...group, label };
    return {
        ...state,
        groups: { ...state.groups, [groupId]: updatedGroup },
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}