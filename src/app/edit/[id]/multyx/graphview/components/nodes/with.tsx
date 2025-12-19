"use client";

import { memo, useMemo } from "react";
import { createPortal } from "react-dom";
import { Handle, Position } from "@xyflow/react";

import type { Value, Variable, WorkflowNode, WorkspaceNode } from "@edit/reducer/types";
import { ValueParameterInfo } from "@edit/reducer/types";
import { ParameterComponent } from "../parameters/parameter";
import { useEditor } from "@edit/reducer/provider";
import { WorkflowNodeInfo } from "@edit/utils";
import { useDragAndDrop, useHeadDrag } from "./draganddrop";

interface WorkflowNodeData {
    groupId: string;
    workflowId: string;
    node: WorkflowNode;
    onNodeClick?: (nodeId: string) => void;
    parentId?: string | null;
}

type RequiredParameter = {
    name: string;
    type: Value["type"];
};

function TypePlaceholder({ type }: { type: Value["type"] }) {
    const meta = ValueParameterInfo[type] ?? ValueParameterInfo.any;
    const base = "inline-flex items-center justify-center font-mono text-lg text-nowrap text-white border-2 border-black/20 border-dashed opacity-90";

    if (meta.shape === "hex") {
        const clip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" } as const;
        return (
            <div className={`${base} ${meta.bgColor} px-3 py-1`} style={clip}>
                <span>{type}</span>
            </div>
        );
    }

    if (meta.shape === "square") {
        return (
            <div className={`${base} ${meta.bgColor} rounded-sm px-3 py-1`}>
                <span>{type}</span>
            </div>
        );
    }

    return (
        <div className={`${base} ${meta.bgColor} rounded-full px-3 py-1`}>
            <span>{type}</span>
        </div>
    );
}

function WithWorkflowNodeComponent({ data }: { data: WorkflowNodeData }) {
    const { node, workflowId, onNodeClick } = data;
    const { state } = useEditor();

    const nodeInfo = WorkflowNodeInfo[node.type];
    const hasBodyField = useMemo(() => WorkflowNodeInfo[node.type].hasBody, [node.type]);

    const { containerRef, dropHint, dndActive, hoverBox, handlers } = useDragAndDrop({
        node,
        workflowId,
        hasBodyField,
    });
    const isHead = node.id === workflowId;
    const { handlers: headDragHandlers } = useHeadDrag({
        enabled: isHead && !dndActive,
        headId: workflowId,
        groupId: data.groupId,
    });

    const requiredParameters = useMemo<RequiredParameter[]>(() => {
        const componentInfo = ("componentInfo" in nodeInfo) ? nodeInfo.componentInfo : undefined;
        if (!componentInfo) return [];
        const idx = componentInfo.parameterIndex;
        const candidate = node.parameters?.[idx];
        if (!candidate || typeof candidate !== "object") return [];
        const maybeVar = candidate as Partial<Variable>;
        if (maybeVar.nodeType !== "variable") return [];
        console.log(candidate);
        const ownerNodeId = typeof maybeVar.ownerNodeId === "string" ? maybeVar.ownerNodeId : "";
        if (!ownerNodeId) return [];

        const owner = state.nodes[ownerNodeId] as WorkspaceNode | undefined;
        console.log("owner", owner);
        if(!owner || owner.nodeType !== "object" && owner.nodeType !== "function") return [];
        const list = owner.node.requiredParameters;
        if (!Array.isArray(list)) return [];
        return list.map(p => ({ name: p.name, type: p.type }));
    }, [node.parameters, state.nodes, state.nodes[workflowId]]);

    return (
        <div
            data-workflow-node-id={node.id}
            className="relative inline-flex no-pan"
            onClick={() => onNodeClick?.(node.id)}
            style={{ minWidth: 100 }}
            ref={containerRef}
            onPointerDown={headDragHandlers.onPointerDown}
            onPointerMove={headDragHandlers.onPointerMove}
            onPointerUp={headDragHandlers.onPointerUp}
            onPointerCancel={headDragHandlers.onPointerCancel}
        >
            {/* Expanded hover target (enabled only during template DnD, so it doesn't block normal node interactions). */}
            <div
                className="absolute inset-y-0"
                style={{
                    left: hoverBox.left,
                    width: hoverBox.width || "100%",
                    pointerEvents: dndActive ? "auto" : "none",
                }}
                onDragEnter={handlers.onDragEnter}
                onDragOver={handlers.onDragOver}
                onDragLeave={handlers.onDragLeave}
                onDrop={handlers.onDrop}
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

            {/* One node, stacked rows, no gaps */}
            <div className="inline-flex flex-col overflow-hidden rounded-lg border-2 border-black/20 text-white shadow-md">
                {/* Target: middle-left */}
                <Handle
                    type="target"
                    position={Position.Left}
                    id="body"
                    className="w-3 h-3 invisible transform -translate-y-1/2"
                    style={{ top: "50%" }}
                />

                {/* Main row */}
                <div className={`inline-flex min-w-[100px] items-center gap-2 ${nodeInfo.bgColor} min-h-18 px-4 py-2 font-semibold whitespace-nowrap`}>
                    <div className="flex font-mono items-center gap-4 tracking-wide text-xl">
                        {nodeInfo.visibleString.map((label, index) => typeof label === "string"
                            ? <span key={index}>{label}</span>
                            : (
                                <ParameterComponent
                                    key={index}
                                    value={node.parameters?.[label]}
                                    types={[typeof nodeInfo.parameters[label]!.type === "number" ? "any" : nodeInfo.parameters[label]!.type]}
                                    inUse={true}
                                    ownerNodeId={workflowId}
                                    hostWorkflowNodeId={node.id}
                                    mustBeVariable={"isVariable" in nodeInfo.parameters[label]!}
                                />
                            )
                        )}
                    </div>
                </div>

                {/* Indented requiredParameters rows */}
                {requiredParameters.map((param, idx) => (
                    <div
                        key={`${param.name}-${idx}`}
                        className={`inline-flex items-center ${nodeInfo.bgColor} px-4 py-2 border-t border-black/20`}
                    >
                        <div className="flex font-mono items-center gap-3 tracking-wide text-xl pl-6">
                            <span>With</span>
                            <span className="font-semibold">{param.name}</span>
                            <span>as</span>
                            <span className="pointer-events-none select-none">
                                <TypePlaceholder type={param.type} />
                            </span>
                        </div>
                    </div>
                ))}

                {/* Source: bottom-left */}
                <Handle
                    type="source"
                    position={Position.Bottom}
                    id="body"
                    className="w-3 h-3 invisible transform translate-x-1/2"
                    style={{ left: 20 }}
                />
            </div>
        </div>
    );
}

export default memo(WithWorkflowNodeComponent);

