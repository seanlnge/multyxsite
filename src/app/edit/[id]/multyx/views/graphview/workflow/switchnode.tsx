"use client";

import { memo, useMemo } from "react";
import { Handle, Position } from '@xyflow/react';
import { GitBranch } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";
import { useEditor } from "../../../reducer/provider";

interface SwitchNodeData {
    node: WorkspaceNode<"switch">;
    onNodeClick?: (nodeId: string) => void;
}

function SwitchNode({ data }: { data: SwitchNodeData }) {
    const { node, onNodeClick } = data;
    const { state } = useEditor();
    const switchNode = node.node;

    const source = useMemo(() => {
        const sourceNode = state.nodes[switchNode.source];
        if(!sourceNode) return "Unknown";
        return sourceNode.nodeName;
    }, [switchNode.source, state.nodes]);
    
    return (
        <div className="relative">
            {/* Main Switch Node */}
            <div
                className={`w-[200px] h-[40px]`}
                onClick={() => onNodeClick?.(node.nodeId)}
            >
                <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />
                
                <div className={`flex flex-row h-full w-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Switch")}`}>
                    {/* Part 1: Node name (left, colored) */}
                    <div className={`min-w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Switch")} ${TypeToBorderColor("Switch")}`}>
                        <GitBranch className="w-5 h-5 text-indigo-200" />
                    </div>
                    
                    {/* Part 2: Source data name (10% opacity) */}
                    <div className="flex items-center px-2 bg-indigo-500/10 flex-1">
                        <div className="text-xs text-slate-400 font-medium truncate">
                            {source}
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
