import type { EditorState } from "../types";

export function clear(state: EditorState) {
    return { ...state, error: undefined, success: undefined };
}

export function error(state: EditorState, message?: string) {
    return { ...state, error: message ?? "There was an error with that request" };
}

export function success(state: EditorState, message?: string) {
    return { ...state, success: message };
}

export function saved(state: EditorState) {
    return { ...state, saving: false, success: "Your code was saved successfully" };
}

export function toggleModal(state: EditorState, value?: boolean) {
    return { ...state, modalOpen: value ?? !state.modalOpen };
}

export function setTesterRunning(state: EditorState, running: boolean) {
    if (state.testerRunning === running) return state;
    return { ...state, testerRunning: running };
}

export function setActiveComponentId(state: EditorState, componentId: string | undefined) {
    return { ...state, activeComponentId: componentId };
}

export function setCamera(state: EditorState, x: number, y: number, zoom: number) {
    return { ...state, cameraX: x, cameraY: y, cameraZoom: zoom };
}

export function setEntityImageRef(state: EditorState, nodeId: string, imageRef: HTMLImageElement) {
    return {
        ...state,
        entityImageRefs: { ...state.entityImageRefs, [nodeId]: imageRef }
    };
}

export function setPendingEntityImage(state: EditorState, nodeId: string, blob: Blob) {
    const entityImageChanges = new Set(state.entityImageChanges);
    entityImageChanges.add(nodeId);
    return {
        ...state,
        pendingEntityImages: { ...state.pendingEntityImages, [nodeId]: blob },
        entityImageChanges,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true }
    };
}

export function setEntityImageAndPending(state: EditorState, nodeId: string, imageRef: HTMLImageElement, blob: Blob) {
    const entityImageChanges = new Set(state.entityImageChanges);
    entityImageChanges.add(nodeId);
    return {
        ...state,
        entityImageRefs: { ...state.entityImageRefs, [nodeId]: imageRef },
        pendingEntityImages: { ...state.pendingEntityImages, [nodeId]: blob },
        entityImageChanges,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true }
    };
}

export function clearPendingEntityImages(state: EditorState) {
    return { ...state, pendingEntityImages: {} };
}