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
    return { ...state, testerRunning: running };
}

export function setActiveComponentId(state: EditorState, componentId: string | undefined) {
    return { ...state, activeComponentId: componentId };
}

export function setCamera(state: EditorState, x: number, y: number, zoom: number) {
    return { ...state, cameraX: x, cameraY: y, cameraZoom: zoom };
}