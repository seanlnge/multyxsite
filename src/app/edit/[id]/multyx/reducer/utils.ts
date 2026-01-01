import type { EditorState, ParameterType, WorkflowNode } from "./types";
import { getParameterTypes as getParameterTypesImpl } from "../workflow/utils";

/**
 * Compatibility wrapper.
 *
 * NOTE: Parameter typing/generic inference lives in `@edit/workflow/utils`.
 * This module exists for older reducer callsites; prefer importing from `@edit/workflow/utils` directly.
 */
export function getParameterTypes(state: EditorState, node: WorkflowNode, index: number): ParameterType[] {
    return getParameterTypesImpl(state, node, index);
}