import { useMemo, useRef } from "react";
import { type WorkspaceNode } from "~/server/workspace/nodes";
import { type EditorState, type Group } from "./types";
import { type Template } from "~/server/workspace/templates";
import { useCustomReducer, type ReturnDispatch } from "~/app/components/hooks/customreducer";
import { actions } from "./actions/index";
import { api } from "~/trpc/react";
import { saveChanges } from "./actions/saving";

export function useEditorState(
    parsedNodes: Record<string, WorkspaceNode>,
    gameId: number,
    template: Template | null,
    groups: Record<string, Group>,
    entityImageUrls: Record<string, string> = {},
    initialNodeDeletions: Set<string> = new Set<string>(),
) {
    const seededNodeDeletions = new Set(initialNodeDeletions);
    const hasSeededDeletions = seededNodeDeletions.size > 0;
    const initialState: EditorState = {
        gameId,
        template,
        nodes: parsedNodes,

        currentNode: undefined,
        activeComponentId: undefined,

        groups,
        pinnedGroupIds: [],
        activeGroup: Object.keys(groups)[0] ?? "",

        saving: false,
        opening: false,
        cameraX: 0,
        cameraY: 0,
        cameraZoom: 1,
        error: undefined,
        success: undefined,
        modalOpen: false,
        testerRunning: false,

        changeTracker: {
            nodeDeletions: new Set(seededNodeDeletions),
            hasUnsavedChanges: hasSeededDeletions,
        },
        nodeHashes: new Map<string, string>(),
        nodeDeletions: new Set(seededNodeDeletions),
        groupHashes: new Map<string, string>(),
        groupDeletions: new Set<string>(),
        entityImageChanges: new Set<string>(),

        entityImageUrls,

        entityImageRefs: {},
        pendingEntityImages: {},
    };

    const saveChangesMutation = api.workspace.saveChanges.useMutation().mutateAsync;
    const { state, dispatch } = useCustomReducer(initialState, actions);

    // Use a ref for state to keep the editor object stable
    const stateRef = useRef(state);
    stateRef.current = state;

    const editor = useMemo(() => ({
        ...dispatch,

        // Because saveChanges includes a hook, it must be separate from the reducer
        saveChanges: () => saveChanges(saveChangesMutation, { ...stateRef.current, dispatch }),
    }), [dispatch, saveChangesMutation]);

    return {
        state,
        editor,
    };
}

export type EditorDispatchState = EditorState & { dispatch: ReturnDispatch<EditorState, typeof actions> };

export type EditorStateAPI = {
    [K in keyof ReturnType<typeof useEditorState>["editor"]]:
    (...args: Parameters<ReturnType<typeof useEditorState>["editor"][K]>) => ReturnType<ReturnType<typeof useEditorState>["editor"][K]>;
};