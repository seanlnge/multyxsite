import { randomUUID } from "../../utils";
import type { EditorState, Group } from "../types";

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

    const pinnedGroupIds = (state.pinnedGroupIds ?? []).filter((x) => x !== groupId);
    const updatedGroups = { ...state.groups };
    delete updatedGroups[groupId];
    const remainingGroupIds = Object.keys(updatedGroups);
    const activeGroup =
        state.activeGroup === groupId ? (remainingGroupIds[0] ?? state.activeGroup) : state.activeGroup;

    return {
        ...state,
        groups: updatedGroups,
        pinnedGroupIds,
        activeGroup,
        groupDeletions: new Set(state.groupDeletions).add(groupId),
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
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
    return {
        ...state,
        groups: nextGroups,
        pinnedGroupIds: nextPinned,
        activeGroup: nextActive,
        groupDeletions,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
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