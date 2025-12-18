"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { createPortal } from "react-dom";
import { Handle, Position, useReactFlow } from '@xyflow/react';
import type { WorkflowNode, WorkflowNodeType } from "@edit/reducer/types";
import { ParameterComponent } from './parameters/parameter';
import { WORKFLOW_TEMPLATE_DRAG_TYPE } from "@edit/constants/dragTypes";
import { BODY_INDENT_X } from "../utils";
import { findWorkflowNode, type WorkflowNodeLocation } from "@edit/workflow/ast";
import { useEditor } from "@edit/reducer/provider";
import { WorkflowNodeInfo } from "@edit/utils";

interface WorkflowNodeData {
    workflowId: string;
    node: WorkflowNode;
    onNodeClick?: (nodeId: string) => void;
    parentId?: string | null;
}

type DropHint =
    | { position: "top"; mode: "full"; action: "before"; line: DropLine }
    | { position: "bottom"; mode: "full"; action: "after"; line: DropLine }
    | { position: "bottom"; mode: "body"; action: "intoBody"; line: DropLine }
    | { position: "bottom"; mode: "afterDepth"; action: "afterAtDepth"; anchorId: string; line: DropLine };

type DropLine = {
    top: number;
    left: number;
    width: number;
};

function WorkflowNodeComponent({ data }: { data: WorkflowNodeData }) {
    const { node, workflowId, onNodeClick } = data;
    const { state, editor } = useEditor();
    const { getViewport } = useReactFlow();

    const containerRef = useRef<HTMLDivElement | null>(null);
    const [dropHint, setDropHint] = useState<DropHint | null>(null);
    const [dndActive, setDndActive] = useState(false);
    const [hoverBox, setHoverBox] = useState<{ left: number; width: number }>({ left: 0, width: 0 });
    const dragDepthRef = useRef(0);
    const dropHandledRef = useRef(false);

    const hasBodyField = useMemo(() => WorkflowNodeInfo[node.type].hasBody, [node.type]);

    const isWorkflowTemplateDrag = useCallback((event: DragEvent) => {
        return Boolean(event.dataTransfer.types?.includes(WORKFLOW_TEMPLATE_DRAG_TYPE));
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
        if (!head || head.nodeType !== "workflow") {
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
    }, [getHeadEl, node.id, updateHoverBoxForNode]);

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
        if (!head || head.nodeType !== "workflow") return null;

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
    }, [computeDropHint, isWorkflowTemplateDrag]);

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

        const raw = event.dataTransfer.getData(WORKFLOW_TEMPLATE_DRAG_TYPE);
        if (!raw) return;

        try {
            const payload = JSON.parse(raw) as { nodeType?: WorkflowNodeType };
            const nodeType = payload?.nodeType;
            if (typeof nodeType !== "string" || !(nodeType in WorkflowNodeInfo)) return;

            const head = state.nodes[workflowId];
            if (!head || head.nodeType !== "workflow") return;

            const hint = computeDropHint(event);
            if (!hint) return;

            const loc = findWorkflowNode(head, node.id);
            if (!loc) return;

            if (hint.action === "intoBody") {
                const firstChildId = loc.node.body?.[0]?.id;
                editor.createWorkflowNode(nodeType, node.id, firstChildId);
                return;
            }

            if (hint.action === "afterAtDepth") {
                const anchorLoc = findWorkflowNode(head, hint.anchorId);
                const parent = anchorLoc?.parent;
                const idx = anchorLoc?.parentIndex ?? null;
                if (!parent || typeof idx !== "number") return;
                const beforeChildId = parent.body?.[idx + 1]?.id;
                editor.createWorkflowNode(nodeType, parent.id, beforeChildId);
                return;
            }

            // before/after require a real parent list
            const parent = loc.parent;
            if (!parent) return; // workflow head: no-op for before/after

            if (hint.action === "before") {
                editor.createWorkflowNode(nodeType, parent.id, node.id);
                return;
            }

            // after: insert before next sibling if any, else append
            const idx = loc.parentIndex ?? -1;
            const nextSiblingId = idx >= 0 ? parent.body?.[idx + 1]?.id : undefined;
            editor.createWorkflowNode(nodeType, parent.id, nextSiblingId);
        } catch {
            // ignore malformed drops
        }
    }, [computeDropHint, editor, isWorkflowTemplateDrag, node.id, state.nodes, workflowId]);

    const nodeInfo = WorkflowNodeInfo[node.type];

    return (
        <div
            data-workflow-node-id={node.id}
            className="relative inline-flex"
            onClick={() => onNodeClick?.(node.id)}
            style={{ minWidth: 100 }}
            ref={containerRef}
        >
            {/* Expanded hover target (enabled only during template DnD, so it doesn't block normal node interactions). */}
            <div
                className="absolute inset-y-0"
                style={{
                    left: hoverBox.left,
                    width: hoverBox.width || "100%",
                    pointerEvents: dndActive ? "auto" : "none",
                }}
                onDragEnter={onDragEnter}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
            />
            {dropHint
                ? createPortal(
                    <div
                        className="pointer-events-none fixed h-1 rounded-sm bg-black dark:bg-white"
                        style={{
                            top: dropHint.line.top,
                            left: dropHint.line.left,
                            width: dropHint.line.width,
                            zIndex: 2147483647,
                        }}
                    />,
                    document.body
                )
                : null}
            <div className={`inline-flex min-w-[100px] items-center gap-2 ${nodeInfo.bgColor} min-h-18 border-2 border-black/20 text-white shadow-md px-4 py-2 font-semibold whitespace-nowrap rounded-lg`}>
                {/* Target: middle-left */}
                <Handle
                    type="target"
                    position={Position.Left}
                    id="body"
                    className="w-3 h-3 invisible transform -translate-y-1/2"
                    style={{ top: '50%' }}
                />

                <div className="flex font-mono items-center gap-4 tracking-wide text-xl">
                    {nodeInfo.visibleString.map((label, index) => typeof label === 'string'
                        ? <span key={index}>{label}</span>
                        : (
                            <ParameterComponent
                                key={index}
                                value={node.parameters?.[label]}
                                types={[nodeInfo.parameters[label]!.type]}
                                inUse={true}
                                ownerNodeId={workflowId}
                                hostWorkflowNodeId={node.id}
                                mustBeVariable={"isVariable" in nodeInfo.parameters[label]!}
                            />
                        )
                    )}
                </div>

                {/* Source: bottom-left */}
                <Handle
                    type="source"
                    position={Position.Bottom}
                    id="body"
                    className={`w-3 h-3 invisible transform translate-x-1/2`}
                    style={{ left: 20 }}
                />
            </div>
        </div>
    );
}

export default memo(WorkflowNodeComponent);