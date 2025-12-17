"use client";

import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { WorkflowNode } from "@edit/reducer/types";
import { WORKFLOW_TYPE_INFO } from "@edit/nodes/nodeInfo";
import { ValueComponent } from './nodes/parameters/values';

interface WorkflowNodeData {
    workflowId: string;
    node: WorkflowNode;
    onNodeClick?: (nodeId: string) => void;
    parentId?: string | null;
}

function WorkflowNodeComponent({ data }: { data: WorkflowNodeData }) {
    const { node, workflowId, onNodeClick } = data;
    const isHead = data.parentId === null || workflowId === node.id;

    const nodeInfo = WORKFLOW_TYPE_INFO[node.type];

    return (
        <div
            className="relative inline-flex"
            onClick={() => onNodeClick?.(node.id)}
            style={{ minWidth: 100 }}
        >
            <div className={`inline-flex min-w-[100px] items-center gap-2 ${nodeInfo.bgColor} text-white shadow-md px-4 py-2 font-semibold whitespace-nowrap rounded-lg ${isHead ? "rounded-t-lg" : ""}`}>
                {/* Target: middle-left */}
                <Handle
                    type="target"
                    position={Position.Left}
                    id="body"
                    className="w-3 h-3 bg-white border border-white/60 invisible transform -translate-y-1/2"
                    style={{ top: '50%' }}
                />

                <div className="flex font-mono items-center gap-4 tracking-wide text-xl">
                    {nodeInfo.visibleString.map((label, index) => typeof label === 'string'
                        ? <span key={index}>{label}</span>
                        : <ValueComponent key={index} value={node.parameters?.[label]} inUse={true} ownerNodeId={workflowId} />
                    )}
                </div>

                {/* Source: bottom-left */}
                <Handle
                    type="source"
                    position={Position.Bottom}
                    id="body"
                    className={`w-3 h-3 bg-white border ${nodeInfo.borderColor} invisible transform translate-x-1/2`}
                    style={{ left: 20 }}
                />
            </div>
        </div>
    );
}

export default memo(WorkflowNodeComponent);