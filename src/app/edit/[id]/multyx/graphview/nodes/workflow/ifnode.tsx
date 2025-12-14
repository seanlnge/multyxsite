"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode, Value } from "@edit/reducer/types";
import { NODE_INFO } from "@edit/nodes/nodeInfo";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { hasIncomingConnection } from "../../utils";
import { ValueComponent } from "../parameters/values";

interface IfNodeData {
    node: WorkspaceNode<"if">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (sourceNodeId: string, targetNodeId?: string, targetField?: "then" | "body") => void;
}

function IfNode({ data }: { data: IfNodeData }) {
    const { node, onNodeClick } = data;
    const ifNode = node.node;

    return (
        <div className="relative inline-flex" style={{ minWidth: 140 }}>
            <div
                className={`inline-flex min-w-[140px] items-center gap-2 rounded-r-lg ${NODE_INFO.if.bgColor} text-white shadow-md min-h-22 px-4 py-2 font-semibold whitespace-nowrap`}
                onClick={() => onNodeClick?.(node.nodeId)}
            >
                <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white border border-white/60 invisible transform translate-x-1/2" style={{ left: 0 }} />

                <div className="flex font-mono items-center gap-4 tracking-wide text-xl">
                    <span>If</span>
                    <ValueComponent value={ifNode.expression} inUse={true} ownerNodeId={node.nodeId} />
                </div>

                <Handle type="source" position={Position.Bottom} id="body" className="w-3 h-3 bg-white border border-purple-200 invisible transform translate-x-1/2" style={{ left: 100 }} />
                <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white border border-purple-200 invisible transform translate-x-1/2" style={{ left: 0 }} />
            </div>
        </div>
    );
}

export default memo(IfNode);

