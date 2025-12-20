"use client";

import { memo, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Handle, Position } from "@xyflow/react";

import type { Value, Variable, WorkflowNode, WorkspaceNode } from "@edit/reducer/types";
import { ParameterComponent } from "../parameters/parameter";
import { useEditor } from "@edit/reducer/provider";
import { WorkflowNodeInfo } from "@edit/utils";
import { useDragAndDrop, useHeadDrag } from "./draganddrop";
import { createParameterDefault, getParameterTypes } from '@edit/workflow/utils';
import { findDescribeNode } from "@edit/workflow/ast";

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
        const variant = "variant" in nodeInfo ? nodeInfo.variant : undefined;
        if (!variant) return [];

        const idx = variant.parameterIndex;
        const candidate = node.parameters[idx];
        if (!candidate || typeof candidate !== "object") return [];

        const maybeVar = candidate as Partial<Variable>;
        if (maybeVar.nodeType !== "variable") return [];
        const ownerNodeId = maybeVar.ownerNodeId;
        if (!ownerNodeId) return [];

        // Find the describe node instead of a basis function node
        const describeNode = findDescribeNode(state.nodes, node.id, ownerNodeId);
        if (!describeNode) return [];

        const top = Array.isArray(describeNode.body) ? describeNode.body : [];
        return top
            .filter((n) => n?.type === "require")
            .map((req): RequiredParameter | null => {
                const param = req.parameters?.[0];
                if (!param) return null;
                const v = param as Partial<Variable>;
                if (v.nodeType !== "variable") return null;
                const meta = req.variables?.[v.variableId ?? ""];
                return {
                    name: meta?.name ?? "param",
                    type: meta?.type ?? "any",
                };
            })
            .filter((x): x is RequiredParameter => x !== null);
    }, [node.parameters, node.id, state.nodes, state.nodes[workflowId]]);

    // Index that the "with" parameters start at
    const reqParamStartIndex = useMemo(() => nodeInfo.visibleString.reduce<number>((acc, curr) => typeof curr === "number" ? acc + 1 : acc, 0), [nodeInfo.visibleString]);

    // Create default values for required parameters (if not already set)
    for(const [index, param] of requiredParameters.entries()) {
        if(node.parameters[reqParamStartIndex + index]) continue;
        node.parameters[reqParamStartIndex + index] = createParameterDefault(param.type);
    }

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
                                    value={node.parameters[label]!}
                                    types={getParameterTypes(state, node, label)}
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
                        <div className="flex font-mono items-center gap-3 tracking-wide text-xl pl-6 font-semibold">
                            <span>With</span>
                            <span className="font-mono">{param.name}</span>
                            <span>as</span>
                            <span className="pointer-events-none select-none">
                                <ParameterComponent
                                    key={param.name}
                                    value={node.parameters[reqParamStartIndex + idx]!}
                                    types={[param.type]}
                                    inUse={true}
                                    ownerNodeId={workflowId}
                                    hostWorkflowNodeId={node.id}
                                />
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