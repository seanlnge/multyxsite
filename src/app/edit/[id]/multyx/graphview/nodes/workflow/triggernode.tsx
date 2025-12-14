"use client";

import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode } from "@edit/reducer/types";
import { NODE_INFO } from "@edit/nodes/nodeInfo";
import { ValueComponent } from '../parameters/values';

interface TriggerNodeData {
    node: WorkspaceNode<"trigger">;
    onNodeClick?: (nodeId: string) => void;
}

function TriggerNode({ data }: { data: TriggerNodeData }) {
    const { node, onNodeClick } = data;
    const triggerNode = node.node;

    return (
        <div
            id="trigger-node-block"
            className="relative inline-flex"
            onClick={() => onNodeClick?.(node.nodeId)}
        >
            <div className={`inline-flex items-center gap-2 rounded-t-lg ${NODE_INFO.trigger.bgColor} text-white shadow-md min-h-22 px-4 py-2 font-semibold whitespace-nowrap`}>
                <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white border border-white/60 invisible transform translate-x-1/2" style={{ left: 0 }} />

                <div className="flex font-mono items-center gap-4 tracking-wide text-xl">
                    <span>When</span>
                    <ValueComponent value={triggerNode.condition} inUse={true} ownerNodeId={node.nodeId} />
                    <span>is true</span>
                </div>

                <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
                <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white border border-fuchsia-200 invisible transform translate-x-1/2" style={{ left: 0 }} />
            </div>
        </div>
    );
}

export default memo(TriggerNode);
