import type { EditorState } from "../types";

export function setCamera(state: EditorState, x: number, y: number, zoom: number) {
    return {
        ...state,
        cameraX: x,
        cameraY: y,
        cameraZoom: zoom,
    };
}

