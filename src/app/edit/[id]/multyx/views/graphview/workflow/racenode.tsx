"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { Timer } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";
import { WorkspaceRace } from "~/lib/types";

interface RaceNodeData {
    node: WorkspaceNode<"race">;
    onNodeClick?: (nodeId: string) => void;
}

function RaceNode({ data }: { data: RaceNodeData }) {
    const { node, onNodeClick } = data;
    const raceNode = node.node;
    
    return (
        <div className="relative">
            {/* Main Race Node */}
            <div
                className={`w-[200px] h-[40px]`}
                onClick={() => onNodeClick?.(node.nodeId)}
            >
                <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />
                
                <div className={`flex flex-row h-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Race")}`}>
                    {/* Part 1: Node name (left, colored) */}
                    <div className={`w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Race")} ${TypeToBorderColor("Race")}`}>
                        <Timer className="w-5 h-5 text-orange-200" />
                    </div>
                </div>
                
                {/* Context handle (hidden, non-interactive) */}
                <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
                
                {/* Single source handle for case connections */}
                <Handle
                    type="source"
                    position={Position.Bottom}
                    id="case"
                    className="w-3 h-3 bg-orange-500"
                />
            </div>
        </div>
    );
}

export default memo(RaceNode);
