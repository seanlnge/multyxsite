"use client";

import { memo, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Handle, Position } from "@xyflow/react";

import type { Value, Variable, WorkflowNode, WorkspaceNode } from "@edit/reducer/types";
import { ParameterComponent } from "../parameters/parameter";
import { useEditor } from "@edit/reducer/provider";
import { WorkflowNodeInfo } from "@edit/utils";
import { useDragAndDrop, useHeadDrag } from "./draganddrop";
import { createParameterDefault, getParameterTypes, getVariableType } from '@edit/workflow/utils';
import { findDescribeNode } from "@edit/workflow/ast";

interface WorkflowNodeData {
    groupId: string;
    workflowId: string;
    node: WorkflowNode;
    onNodeClick?: (nodeId: string) => void;
    parentId?: string | null;
}

import type { ParameterType } from "@edit/reducer/types";

type RequiredParameter = {
    name: string;
    type: ParameterType;
    mustBeVariable?: boolean;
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
        if (describeNode && describeNode.schema) {
            return Object.values(describeNode.schema)
                .filter(info => info.isInput !== false)
                .map(info => ({
                    name: info.name,
                    type: info.type,
                    mustBeVariable: info.mustBeVariable,
                }));
        }

        // Special case for "create" node and "template" type
        if (node.type === "create") {
            const varType = getVariableType(state, candidate as Variable, workflowId);
            if (varType === "template") {
                return [
                    { name: "x", type: "number", mustBeVariable: true },
                    { name: "y", type: "number", mustBeVariable: true },
                ];
            }
        }

        return [];
    }, [node.parameters, node.id, state.nodes, state.nodes[workflowId], node.type]);

    // Index that the "with" parameters start at
    const reqParamStartIndex = useMemo(() => nodeInfo.visibleString.reduce<number>((acc, curr) => typeof curr === "number" ? acc + 1 : acc, 0), [nodeInfo.visibleString]);

    // Create default values for required parameters (if not already set)
    for(const [index, param] of requiredParameters.entries()) {
        const paramIdx = reqParamStartIndex + index;
        if(node.parameters[paramIdx]) continue;

        if (node.type === "create" && param.mustBeVariable) {
            const variant = "variant" in nodeInfo ? nodeInfo.variant : undefined;
            const spawnVar = variant ? node.parameters[variant.parameterIndex] as Variable : undefined;
            if (spawnVar && spawnVar.nodeType === "variable") {
                const fieldVarId = `${spawnVar.variableId}.${param.name}`;
                node.parameters[paramIdx] = {
                    nodeType: "variable",
                    ownerNodeId: node.id,
                    variableId: fieldVarId,
                    isSpawn: true,
                } satisfies Variable;
                
                // Ensure metadata exists in variables record
                if (!node.variables[fieldVarId]) {
                    const spawnVarName = node.variables[spawnVar.variableId]?.name ?? "obj";
                    node.variables[fieldVarId] = {
                        name: `${spawnVarName}.${param.name}`,
                        type: param.type as ParameterType,
                    };
                }
                continue;
            }
        }

        node.parameters[paramIdx] = createParameterDefault(param.type);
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
            <div className={`${nodeInfo.bgColor} border-2 border-black/20 inline-flex flex-col overflow-hidden rounded-lg text-white shadow-md`}>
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
                                    types={getParameterTypes(state, node, label, workflowId)}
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
                        className={`inline-flex items-center px-4 py-2 border-t border-black/20`}
                    >
                        <div className="flex font-mono items-center gap-3 tracking-wide text-xl pl-6 font-semibold">
                            <span>With</span>
                            <span className="font-mono">{param.name}</span>
                            <span>as</span>
                            <ParameterComponent
                                key={param.name}
                                value={node.parameters[reqParamStartIndex + idx]!}
                                types={[param.type]}
                                inUse={true}
                                ownerNodeId={workflowId}
                                hostWorkflowNodeId={node.id}
                                mustBeVariable={param.mustBeVariable}
                            />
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