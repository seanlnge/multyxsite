import { randomUUID } from "../../utils";
import type { EditorState, Group, WorkspaceNode } from "../types";

export function setActiveGroup(state: EditorState, groupId: string) {
    const group = (state.groups as any)[groupId] as any;

    let nextCurrentNode = state.currentNode;
    let nextActiveComponentId = state.activeComponentId;

    if (group?.type === "group") {
        const headId = (group.headIds as string[] | undefined)?.[0];
        nextCurrentNode = headId ? (state.nodes[headId] as WorkspaceNode) : undefined;
        nextActiveComponentId = headId;
    } else if (group?.type === "display") {
        nextCurrentNode = state.nodes[group.id] as WorkspaceNode;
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
    if (!group || (group as any).type !== "group") return state;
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
    delete (updatedGroups as any)[groupId];
    const remainingGroupIds = Object.keys(updatedGroups);
    const activeGroup =
        state.activeGroup === groupId ? (remainingGroupIds[0] ?? state.activeGroup) : state.activeGroup;

    return { ...state, groups: updatedGroups, pinnedGroupIds, activeGroup };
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
    return { ...state, groups: { ...state.groups, [id]: newGroup }, activeGroup: id };
}

export function addHeadToGroup(state: EditorState, groupId: string, headId: string) {
    const group = state.groups[groupId];
    if (!group || (group as any).type !== "group") return state;
    if ((group as any).headIds.includes(headId)) return state;
    const updatedGroup: Group = {
        ...(group as any),
        headIds: [...(group as any).headIds, headId],
        headPositions: {
            ...(group as any).headPositions,
            [headId]: (group as any).headPositions[headId] ?? { x: 0, y: 0 },
        },
    };
    return { ...state, groups: { ...state.groups, [groupId]: updatedGroup } };
}

export function removeHeadFromGroup(state: EditorState, groupId: string, headId: string) {
    const group = state.groups[groupId];
    if (!group || (group as any).type !== "group") return state;
    const nextHeadIds = (group as any).headIds.filter((id: string) => id !== headId);
    const { [headId]: _removed, ...restPositions } = (group as any).headPositions;
    const updatedGroup: Group = { ...(group as any), headIds: nextHeadIds, headPositions: restPositions };
    const nextGroups: Record<string, Group> = { ...(state.groups as any), [groupId]: updatedGroup };
    let nextPinned = state.pinnedGroupIds?.filter((x) => x !== groupId) ?? [];
    let nextActive = state.activeGroup;
    if (nextHeadIds.length === 0) {
        delete (nextGroups as any)[groupId];
        const remainingGroupIds = Object.keys(nextGroups);
        nextActive = state.activeGroup === groupId ? (remainingGroupIds[0] ?? state.activeGroup) : state.activeGroup;
        nextPinned = nextPinned.filter((x) => x !== groupId);
    }
    return { ...state, groups: nextGroups, pinnedGroupIds: nextPinned, activeGroup: nextActive };
}

export function updateHeadPosition(state: EditorState, groupId: string, headId: string, x: number, y: number) {
    const group = state.groups[groupId];
    if (!group || (group as any).type !== "group") return state;
    const updatedGroup: Group = {
        ...(group as any),
        headPositions: { ...(group as any).headPositions, [headId]: { x, y } },
    };
    return { ...state, groups: { ...state.groups, [groupId]: updatedGroup } };
}

export function renameGroup(state: EditorState, groupId: string, label: string) {
    const group = state.groups[groupId];
    if (!group || (group as any).type !== "group") return state;
    const updatedGroup: Group = { ...(group as any), label };
    return { ...state, groups: { ...state.groups, [groupId]: updatedGroup } };
}