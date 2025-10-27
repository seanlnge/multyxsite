"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { GitBranch } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";

interface SwitchNodeData {
    node: WorkspaceNode<"switch">;
    onNodeClick?: (nodeId: string) => void;
}

function SwitchNode({ data }: NodeProps) {
    const { node, onNodeClick } = data as unknown as SwitchNodeData;
    const switchNode = node.node as any;
    
    return (
        <div className="relative">
            {/* Main Switch Node */}
            <div
                className={`w-[200px] h-[40px]`}
                onClick={() => onNodeClick?.(node.nodeId)}
            >
                <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />
                
                <div className="flex flex-row h-full bg-slate-500/10 rounded-lg">
                    {/* Part 1: Node name (left, colored) */}
                    <div className={`w-20 min-w-[80px] flex items-center justify-center cursor-pointer rounded-l-lg transition-all hover:shadow-xl ${TypeToBgColor("Switch")} ${TypeToBorderColor("Switch")}`}>
                        <GitBranch className="w-5 h-5 text-indigo-200" />
                    </div>
                    
                    {/* Part 2: Source data name (10% opacity) */}
                    <div className="flex items-center px-2 bg-indigo-500/10 rounded-r-lg flex-1">
                        <div className="text-xs text-slate-400 font-medium truncate">
                            {switchNode.source || "Data"}
                        </div>
                    </div>
                </div>
                
                {/* Single source handle for case connections */}
                <Handle
                    type="source"
                    position={Position.Bottom}
                    id="case"
                    className="w-3 h-3 bg-indigo-500"
                />
            </div>
        </div>
    );
}

export default memo(SwitchNode);
