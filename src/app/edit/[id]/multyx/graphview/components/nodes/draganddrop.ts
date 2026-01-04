"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent, type PointerEvent as ReactPointerEvent } from "react";
import { useReactFlow } from "@xyflow/react";

import type { WorkflowNode, WorkflowNodeType, Variable, Value } from "@edit/reducer/types";
import { WORKFLOW_TEMPLATE_DRAG_TYPE } from "@edit/constants/dragTypes";
import { MULTYX_VALUE_MIME } from "../parameters/valuedrop";
import { BODY_INDENT_X } from "@edit/graphview/utils";
import { findWorkflowNode, type WorkflowNodeLocation } from "@edit/workflow/ast";
import { useEditor } from "@edit/reducer/provider";
import { WorkflowNodeInfo } from "@edit/utils";

export type DropLine = {
    top: number;
    left: number;
    width: number;
};

export type DropHint =
    | { position: "top"; mode: "full"; action: "before"; line: DropLine }
    | { position: "bottom"; mode: "full"; action: "after"; line: DropLine }
    | { position: "bottom"; mode: "body"; action: "intoBody"; line: DropLine }
    | { position: "bottom"; mode: "afterDepth"; action: "afterAtDepth"; anchorId: string; line: DropLine };

export function useDragAndDrop(opts: {
    node: WorkflowNode;
    workflowId: string;
    hasBodyField: boolean;
}) {
    const { node, workflowId, hasBodyField } = opts;
    const { state, editor } = useEditor();
    const { getViewport } = useReactFlow();

    const containerRef = useRef<HTMLDivElement | null>(null);
    const [dropHint, setDropHint] = useState<DropHint | null>(null);
    const [dndActive, setDndActive] = useState(false);
    const [hoverBox, setHoverBox] = useState<{ left: number; width: number }>({ left: 0, width: 0 });
    const dragDepthRef = useRef(0);
    const dropHandledRef = useRef(false);

    const isWorkflowTemplateDrag = useCallback((event: DragEvent) => {
        return Boolean(event.dataTransfer.types?.includes(WORKFLOW_TEMPLATE_DRAG_TYPE)) ||
               Boolean(event.dataTransfer.types?.includes(MULTYX_VALUE_MIME));
    }, []);

    const getHeadEl = useCallback(() => {
        return document.querySelector<HTMLElement>(`[data-workflow-node-id="${workflowId}"]`);
    }, [workflowId]);

    const computeMaxOutdentIndex = useCallback((head: WorkflowNode, loc: WorkflowNodeLocation): number => {
        // Returns the smallest anchor index allowed (most-outdented), based on the "last child chain" rule.
        // Indexing is in the ancestor chain [head..target], so minimum is 1 (never above head).
        const chain: WorkflowNodeLocation[] = [];
        let cur: WorkflowNodeLocation | null = loc;
        while (cur) {
            chain.push(cur);
            if (!cur.parent) break;
            cur = findWorkflowNode(head, cur.parent.id);
        }
        chain.reverse();
        const depth = chain.length - 1;
        if (depth < 1) return 1;

        let minAnchorIndex = depth;
        let i = depth;
        while (i > 0) {
            const child = chain[i]!;
            const parent = child.parent;
            const idx = child.parentIndex;
            if (!parent || idx === null) break;
            const isLast = idx === (parent.body?.length ?? 0) - 1;
            if (!isLast) break;
            i -= 1;
            minAnchorIndex = i;
        }
        return Math.max(1, minAnchorIndex);
    }, []);

    const updateHoverBoxForNode = useCallback(() => {
        const nodeEl = containerRef.current;
        if (!nodeEl) return;
        const rect = nodeEl.getBoundingClientRect();

        const headEl = getHeadEl();
        const headRect = headEl?.getBoundingClientRect();
        if (!headRect) {
            setHoverBox({ left: 0, width: rect.width });
            return;
        }

        const zoom = getViewport().zoom ?? 1;
        const stepPx = BODY_INDENT_X * zoom;

        const head = state.nodes[workflowId];
        if (head?.nodeType !== "workflow") {
            setHoverBox({ left: 0, width: rect.width });
            return;
        }

        const loc = findWorkflowNode(head, node.id);
        if (!loc) {
            setHoverBox({ left: 0, width: rect.width });
            return;
        }

        // Leftmost possible bar start (screen px) is clamped by last-child chain.
        const minAnchorIndex = computeMaxOutdentIndex(head, loc);
        const leftmostScreen = headRect.left + minAnchorIndex * stepPx;

        // Convert screen px -> local (unscaled) px for the absolute-positioned hover box inside the zoomed node layer.
        const extendLeftLocal = Math.max(0, (rect.left - leftmostScreen) / zoom);
        const widthLocal = (rect.width / zoom) + extendLeftLocal;
        setHoverBox({ left: -extendLeftLocal, width: widthLocal });
    }, [computeMaxOutdentIndex, getHeadEl, getViewport, node.id, state.nodes, workflowId]);

    // Ensure only one node shows a drop indicator at a time (prevents "stuck" or duplicated highlights).
    useEffect(() => {
        const onHover = (e: Event) => {
            const detail = (e as CustomEvent<{ nodeId?: string | null }>).detail;
            const hoveredId = detail?.nodeId ?? null;
            if (hoveredId && hoveredId !== node.id) {
                dragDepthRef.current = 0;
                setDropHint(null);
            }
        };
        const onStart = () => {
            dropHandledRef.current = false;
            setDndActive(true);
            // Expand hover box immediately so gutter-hover works even before touching the node.
            requestAnimationFrame(() => updateHoverBoxForNode());
        };
        const onEnd = () => {
            dragDepthRef.current = 0;
            setDropHint(null);
            setDndActive(false);
        };
        window.addEventListener("workflow-template-hover", onHover as EventListener);
        window.addEventListener("workflow-template-start", onStart);
        window.addEventListener("workflow-template-end", onEnd);
        return () => {
            window.removeEventListener("workflow-template-hover", onHover as EventListener);
            window.removeEventListener("workflow-template-start", onStart);
            window.removeEventListener("workflow-template-end", onEnd);
        };
    }, [node.id, updateHoverBoxForNode]);

    const computeDropHint = useCallback((event: DragEvent): DropHint | null => {
        const nodeEl = containerRef.current;
        if (!nodeEl) return null;

        const rect = nodeEl.getBoundingClientRect();
        const headEl = getHeadEl();
        const headRect = headEl?.getBoundingClientRect();
        const zoom = getViewport().zoom ?? 1;
        const stepPx = BODY_INDENT_X * zoom;

        const relY = event.clientY - rect.top;
        const relX = event.clientX - rect.left;
        const isTopHalf = relY < rect.height / 2;

        // We render the indicator via a portal in viewport coordinates.
        // With h-1 (4px), offset by 2px to center on the edge.
        const lineTop = isTopHalf ? (rect.top - 2) : (rect.bottom - 2);

        const head = state.nodes[workflowId];
        if (head?.nodeType !== "workflow") return null;

        const loc = findWorkflowNode(head, node.id);
        if (!loc) return null;

        const isWorkflowHead = !loc.parent; // parent === null => root/head

        // TOP HALF: always highlight full width, insert before target (unless target is the workflow head).
        if (isTopHalf) {
            if (isWorkflowHead) return null;
            return {
                position: "top",
                mode: "full",
                action: "before",
                line: { top: lineTop, left: rect.left, width: rect.width },
            };
        }

        // BOTTOM HALF: if cursor is in the extra hover box LEFT of the node, pick an indent level and insert AFTER the
        // node at that depth (outdenting as needed).
        // Highlight spans from (headLeft + BODY_INDENT_X * level) -> targetRight. (BODY_INDENT_X is in graph units, so multiply by zoom.)
        if (headRect && event.clientX < rect.left) {
            // Build the ancestor chain (locations) from head -> ... -> target
            const chain: WorkflowNodeLocation[] = [];
            let cur: WorkflowNodeLocation | null = loc;
            while (cur) {
                chain.push(cur);
                if (!cur.parent) break;
                cur = findWorkflowNode(head, cur.parent.id);
            }
            chain.reverse();

            const depth = chain.length - 1; // chain[0] is head, chain[depth] is target
            if (depth >= 1) {
                // Furthest outdent allowed: only as far up as the chain remains "last child" at each step.
                let minAnchorIndex = depth; // smallest (most-outdented) anchor index permitted
                let i = depth;
                while (i > 0) {
                    const child = chain[i]!;
                    const parent = child.parent;
                    const idx = child.parentIndex;
                    if (!parent || idx === null) break;
                    const isLast = idx === (parent.body?.length ?? 0) - 1;
                    if (!isLast) break;
                    i -= 1;
                    minAnchorIndex = i;
                }
                minAnchorIndex = Math.max(1, minAnchorIndex); // never outdent above the head

                const rawLevel = Math.floor((event.clientX - headRect.left) / stepPx);
                const level = Math.max(minAnchorIndex, Math.min(depth, rawLevel));
                const anchorLoc = chain[level];
                if (!anchorLoc) return null;
                const left = headRect.left + level * stepPx;
                return {
                    position: "bottom",
                    mode: "afterDepth",
                    action: "afterAtDepth",
                    anchorId: anchorLoc.node.id,
                    line: { top: lineTop, left, width: Math.max(0, rect.right - left) },
                };
            }
        }

        // Bottom-half rules for body-field nodes (if/loop).
        if (hasBodyField) {
            const bodyLen = Array.isArray(loc.node.body) ? loc.node.body.length : 0;

            // If body is empty and hovering in (0..BODY_INDENT_X): highlight full width and insert AFTER target.
            if (bodyLen === 0 && relX < stepPx) {
                return {
                    position: "bottom",
                    mode: "full",
                    action: "after",
                    line: { top: lineTop, left: rect.left, width: rect.width },
                };
            }

            // If body has children OR hovering (BODY_INDENT_X..width): highlight indented and insert as FIRST child in target.body.
            const left = rect.left + stepPx;
            return {
                position: "bottom",
                mode: "body",
                action: "intoBody",
                line: { top: lineTop, left, width: Math.max(0, rect.width - stepPx) },
            };
        }

        // No body field: insert AFTER target in its parent's body (full width, below).
        return {
            position: "bottom",
            mode: "full",
            action: "after",
            line: { top: lineTop, left: rect.left, width: rect.width },
        };
    }, [getHeadEl, getViewport, hasBodyField, node.id, state.nodes, workflowId]);

    const onDragEnter = useCallback((event: DragEvent) => {
        if (!isWorkflowTemplateDrag(event)) return;
        event.stopPropagation();
        dragDepthRef.current += 1;
        dropHandledRef.current = false;
        setDndActive(true);
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";

        // Ensure hover box stays in sync with zoom + max-outdent chain.
        updateHoverBoxForNode();

        const hint = computeDropHint(event);
        setDropHint(hint);
        window.dispatchEvent(new CustomEvent("workflow-template-hover", { detail: { nodeId: node.id } }));
    }, [computeDropHint, isWorkflowTemplateDrag, node.id, updateHoverBoxForNode]);

    const onDragOver = useCallback((event: DragEvent) => {
        if (!isWorkflowTemplateDrag(event)) return;
        event.stopPropagation();
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        const hint = computeDropHint(event);
        setDropHint(hint);
        window.dispatchEvent(new CustomEvent("workflow-template-hover", { detail: { nodeId: node.id } }));
    }, [computeDropHint, isWorkflowTemplateDrag, node.id]);

    const onDragLeave = useCallback((event: DragEvent) => {
        if (!isWorkflowTemplateDrag(event)) return;
        event.stopPropagation();
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) {
            dropHandledRef.current = false;
            setDropHint(null);
        }
    }, [isWorkflowTemplateDrag]);

    const onDrop = useCallback((event: DragEvent) => {
        if (!isWorkflowTemplateDrag(event)) return;
        event.stopPropagation();
        event.preventDefault();
        if (dropHandledRef.current) return;
        dropHandledRef.current = true;
        dragDepthRef.current = 0;
        setDropHint(null);
        setDndActive(false);
        window.dispatchEvent(new CustomEvent("workflow-template-end"));

        let nodeType: WorkflowNodeType | undefined;
        let initialParameters: (Variable | Value)[] | undefined;

        const workflowRaw = event.dataTransfer.getData(WORKFLOW_TEMPLATE_DRAG_TYPE);
        if (workflowRaw) {
            try {
                const payload = JSON.parse(workflowRaw) as { nodeType?: WorkflowNodeType; subtree?: WorkflowNode };
                
                if (payload.subtree) {
                    const hint = computeDropHint(event);
                    if (!hint) return;

                    if (hint.action === "intoBody") {
                        editor.insertWorkflowSubtree(payload.subtree, node.id);
                    } else if (hint.action === "afterAtDepth") {
                        editor.insertWorkflowSubtree(payload.subtree, hint.anchorId);
                    } else {
                        const head = state.nodes[workflowId] as WorkflowNode;
                        const loc = findWorkflowNode(head, node.id);
                        if (loc?.parent) {
                            const idx = loc.parentIndex ?? -1;
                            const nextSiblingId = idx >= 0 ? loc.parent.body?.[idx + 1]?.id : undefined;
                            editor.insertWorkflowSubtree(payload.subtree, loc.parent.id, nextSiblingId);
                        }
                    }
                    return;
                }

                nodeType = payload?.nodeType;
            } catch { /* ignore */ }
        } else {
            const valueRaw = event.dataTransfer.getData(MULTYX_VALUE_MIME);
            if (valueRaw) {
                try {
                    const variable = JSON.parse(valueRaw) as Variable;
                    if (variable?.nodeType === "variable") {
                        nodeType = "set";
                        initialParameters = [variable];
                    }
                } catch { /* ignore */ }
            }
        }

        if (!nodeType || !(nodeType in WorkflowNodeInfo)) return;

        try {
            const head = state.nodes[workflowId];
            if (head?.nodeType !== "workflow") return;

            const hint = computeDropHint(event);
            if (!hint) return;

            const loc = findWorkflowNode(head, node.id);
            if (!loc) return;

            const config = initialParameters ? { parameters: initialParameters } : undefined;

            if (hint.action === "intoBody") {
                const firstChildId = loc.node.body?.[0]?.id;
                editor.createWorkflowNode(nodeType, node.id, firstChildId, undefined, config);
                return;
            }

            if (hint.action === "afterAtDepth") {
                const anchorLoc = findWorkflowNode(head, hint.anchorId);
                const parent = anchorLoc?.parent;
                const idx = anchorLoc?.parentIndex ?? null;
                if (!parent || typeof idx !== "number") return;
                const beforeChildId = parent.body?.[idx + 1]?.id;
                editor.createWorkflowNode(nodeType, parent.id, beforeChildId, undefined, config);
                return;
            }

            // before/after require a real parent list
            const parent = loc.parent;
            if (!parent) return; // workflow head: no-op for before/after

            if (hint.action === "before") {
                editor.createWorkflowNode(nodeType, parent.id, node.id, undefined, config);
                return;
            }

            // after: insert before next sibling if any, else append
            const idx = loc.parentIndex ?? -1;
            const nextSiblingId = idx >= 0 ? parent.body?.[idx + 1]?.id : undefined;
            editor.createWorkflowNode(nodeType, parent.id, nextSiblingId, undefined, config);
        } catch {
            // ignore malformed drops
        }
    }, [computeDropHint, editor, isWorkflowTemplateDrag, node.id, state.nodes, workflowId]);

    return {
        containerRef,
        dropHint,
        dndActive,
        hoverBox,
        handlers: { onDragEnter, onDragOver, onDragLeave, onDrop },
    };
}

type HeadDragDetail = {
    headId: string;
    groupId: string;
    delta: { x: number; y: number };
    clientX: number;
    clientY: number;
};

type HeadDragStartDetail = {
    headId: string;
    groupId: string;
    start: { x: number; y: number };
    clientX: number;
    clientY: number;
};

export function useHeadDrag(opts: {
    enabled: boolean;
    headId: string;
    groupId: string;
}) {
    const { enabled, headId, groupId } = opts;
    const { screenToFlowPosition } = useReactFlow();

    const dragRef = useRef<null | {
        pointerId: number;
        started: boolean;
        startClient: { x: number; y: number };
        startFlow: { x: number; y: number };
        lastDelta: { x: number; y: number };
        cleanup?: () => void;
    }>(null);
    const rafRef = useRef<number | null>(null);
    const pendingMoveRef = useRef<HeadDragDetail | null>(null);
    const prevUserSelectRef = useRef<string | null>(null);

    const isInteractiveTarget = (target: EventTarget | null): boolean => {
        const el = target as HTMLElement | null;
        if (!el) return false;
        return Boolean(
            el.closest(
                [
                    "input",
                    "textarea",
                    "select",
                    "button",
                    "a",
                    "[contenteditable='true']",
                    "[data-no-head-drag='true']",
                ].join(","),
            ),
        );
    };

    const onPointerDown = useCallback((e: ReactPointerEvent<HTMLElement>) => {
        if (!enabled) return;
        if (e.button !== 0) return; // left click only
        if (isInteractiveTarget(e.target)) return;

        // With React Flow parent/child nodes ("subflows"), descendants can be DOM-nested under the head.
        // Ensure we only start a head-drag when the pointer event originated on the head node itself,
        // not on a descendant workflow node.
        const originWorkflowNode = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-workflow-node-id]");
        const originWorkflowNodeId = originWorkflowNode?.dataset.workflowNodeId;
        if (originWorkflowNodeId && originWorkflowNodeId !== headId) return;

        const startFlow = screenToFlowPosition({ x: e.clientX, y: e.clientY });

        // Prevent selection while dragging (helps avoid "sticky" browser interactions on fast drags).
        prevUserSelectRef.current = document.body.style.userSelect;
        document.body.style.userSelect = "none";

        const dragState = {
            pointerId: e.pointerId,
            started: false,
            startClient: { x: e.clientX, y: e.clientY },
            startFlow,
            lastDelta: { x: 0, y: 0 },
            cleanup: undefined as (() => void) | undefined,
        };
        dragRef.current = dragState;

        const flushMove = () => {
            rafRef.current = null;
            const pending = pendingMoveRef.current;
            if (!pending) return;
            pendingMoveRef.current = null;
            window.dispatchEvent(new CustomEvent<HeadDragDetail>("workflow-head-pointer-move", { detail: pending }));
        };

        const onMove = (evt: PointerEvent) => {
            const drag = dragRef.current;
            if (!enabled || !drag) return;
            if (evt.pointerId !== drag.pointerId) return;

            const dxClient = evt.clientX - drag.startClient.x;
            const dyClient = evt.clientY - drag.startClient.y;
            const moved = (dxClient * dxClient + dyClient * dyClient) >= 9; // 3px threshold

            const curFlow = screenToFlowPosition({ x: evt.clientX, y: evt.clientY });
            const delta = { x: curFlow.x - drag.startFlow.x, y: curFlow.y - drag.startFlow.y };
            drag.lastDelta = delta;

            if (!drag.started && moved) {
                drag.started = true;
                window.dispatchEvent(new CustomEvent<HeadDragStartDetail>("workflow-head-pointer-start", {
                    detail: { headId, groupId, start: drag.startFlow, clientX: evt.clientX, clientY: evt.clientY },
                }));
            }
            if (!drag.started) return;

            // While head-dragging, don't let the pane pan/selection kick in.
            evt.preventDefault();

            // Broadcast hover group for tab highlighting / drop target UI.
            const target = document.elementFromPoint(evt.clientX, evt.clientY);
            const targetGroup = target?.closest("[data-group-id]") as HTMLElement | null;
            const targetGroupId = targetGroup?.dataset.groupId ?? null;
            window.dispatchEvent(new CustomEvent("head-drag-hover", { detail: { groupId: targetGroupId } }));

            pendingMoveRef.current = { headId, groupId, delta, clientX: evt.clientX, clientY: evt.clientY };
            rafRef.current ??= requestAnimationFrame(flushMove);
        };

        const onUpOrCancel = (evt: PointerEvent) => {
            const drag = dragRef.current;
            if (!enabled || !drag) return;
            if (evt.pointerId !== drag.pointerId) return;

            // Flush any pending move first so we don't "snap" on end.
            if (rafRef.current != null) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
            if (pendingMoveRef.current) {
                window.dispatchEvent(new CustomEvent<HeadDragDetail>("workflow-head-pointer-move", { detail: pendingMoveRef.current }));
                pendingMoveRef.current = null;
            }

            const delta = drag.lastDelta;
            const started = drag.started;

            dragRef.current = null;

            window.removeEventListener("pointermove", onMove as EventListener);
            window.removeEventListener("pointerup", onUpOrCancel as EventListener);
            window.removeEventListener("pointercancel", onUpOrCancel as EventListener);

            // Restore selection.
            document.body.style.userSelect = prevUserSelectRef.current ?? "";
            prevUserSelectRef.current = null;

            if (!started) return;
            evt.preventDefault();

            window.dispatchEvent(new CustomEvent<HeadDragDetail>("workflow-head-pointer-end", {
                detail: { headId, groupId, delta, clientX: evt.clientX, clientY: evt.clientY },
            }));
            window.dispatchEvent(new CustomEvent("head-drag-end"));
        };

        // Attach global listeners so we keep getting updates even if the node rerenders/unmounts during drag.
        window.addEventListener("pointermove", onMove, { passive: false });
        window.addEventListener("pointerup", onUpOrCancel, { passive: false });
        window.addEventListener("pointercancel", onUpOrCancel, { passive: false });

        dragState.cleanup = () => {
            window.removeEventListener("pointermove", onMove as EventListener);
            window.removeEventListener("pointerup", onUpOrCancel as EventListener);
            window.removeEventListener("pointercancel", onUpOrCancel as EventListener);
            if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
            pendingMoveRef.current = null;
            document.body.style.userSelect = prevUserSelectRef.current ?? "";
            prevUserSelectRef.current = null;
        };

        // Don't preventDefault here; allow click if the user doesn't move.
        e.stopPropagation();
    }, [enabled, headId, groupId, screenToFlowPosition]);

    // Cleanup on unmount (defensive).
    useEffect(() => {
        return () => {
            dragRef.current?.cleanup?.();
            dragRef.current = null;
        };
    }, []);

    return {
        handlers: {
            onPointerDown,
        },
    };
}


