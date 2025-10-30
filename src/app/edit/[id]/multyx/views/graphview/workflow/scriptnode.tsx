"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { Braces } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";

interface ScriptNodeData {
    node: WorkspaceNode<"script">;
    onNodeClick?: (nodeId: string) => void;
}

function ScriptNode({ data }: { data: ScriptNodeData }) {
    const { node, onNodeClick } = data;
    const scriptNode = node.node;

    const isOrphaned = !scriptNode.then;

    return (
        <div
            className={`w-[200px] h-[40px] relative`}
            onClick={() => onNodeClick?.(node.nodeId)}
        >
            <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />

            <div className={`flex w-full h-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Script")}`}>
                {/* Left colored icon strip */}
                <div className={`min-w-14 flex items-center justify-center ${TypeToBgColor("Script")} ${TypeToBorderColor("Script")}`}>
                    <Braces className="w-5 h-5 text-rose-200" />
                </div>
                {/* Right transparent content */}
                <div className="flex items-center px-2 bg-rose-400/10 flex-1 gap-2">
                    <span className="text-[10px] px-1.5 py-0.5 rounded-sm border border-rose-400/40 bg-rose-400/10 text-black/80 dark:text-white/90 truncate">
                        {scriptNode.context?.name ?? "Result"}: {scriptNode.context?.type ?? "any"}
                    </span>
                </div>
            </div>

            <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
            <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white" />
        </div>
    );
}

export default memo(ScriptNode);


