"use client";

import { memo, useEffect, useMemo } from 'react';
import { createPortal } from "react-dom";
import { Handle, Position } from '@xyflow/react';
import type { WorkflowNode } from "@edit/reducer/types";
import { ParameterComponent } from '../parameters/parameter';
import { WorkflowNodeInfo } from "@edit/utils";
import { useDragAndDrop, useHeadDrag } from "./draganddrop";
import { useEditor } from '@edit/reducer/provider';
import { createParameterDefault, getParameterTypes } from '@edit/workflow/utils';

interface WorkflowNodeData {
    groupId: string;
    workflowId: string;
    node: WorkflowNode;
    onNodeClick?: (nodeId: string) => void;
    parentId?: string | null;
}

function WorkflowNodeComponent({ data }: { data: WorkflowNodeData }) {
    const { node, workflowId, onNodeClick } = data;
    const { state, editor } = useEditor();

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

    const nodeInfo = WorkflowNodeInfo[node.type];
    useEffect(() => {
        let changed = false;
        const nextParameters = [...node.parameters];

        for (const index of nodeInfo.parameters.keys()) {
            if (nextParameters[index]) continue;
            
            const types = getParameterTypes(state, node, index, workflowId);
            const firstType = types[0];
            if (firstType) {
                nextParameters[index] = createParameterDefault(firstType);
                changed = true;
            }
        }

        if (changed) {
            editor.updateNode(node.id, { parameters: nextParameters });
        }
    }, [node.id, node.parameters, nodeInfo.parameters, state, workflowId, editor]);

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
                                value={node.parameters[label]!}
                                types={getParameterTypes(state, node, label, workflowId)}
                                inUse={true}
                                ownerNodeId={workflowId}
                                hostWorkflowNodeId={node.id}
                                mustBeVariable={"isVariable" in nodeInfo.parameters[label]!}
                                isSpawnSlot={Boolean((nodeInfo.parameters[label] as any).isSpawn)}
                                parameterIndex={label}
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
