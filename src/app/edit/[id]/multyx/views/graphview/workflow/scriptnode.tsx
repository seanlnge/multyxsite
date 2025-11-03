"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";
import { NODE_INFO } from "../../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

interface ScriptNodeData {
    node: WorkspaceNode<"script">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (sourceNodeId: string) => void;
}

function ScriptNode({ data }: { data: ScriptNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const scriptNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);

    const isOrphaned = !scriptNode.then;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div
                    className={`w-[200px] h-[40px] relative`}
                    onClick={() => onNodeClick?.(node.nodeId)}
                    onMouseEnter={() => setIsNodeHovered(true)}
                    onMouseLeave={() => setIsNodeHovered(false)}
                >
                    <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />

                    <div className={`flex w-full h-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Script")}`}>
                        {/* Left colored icon strip */}
                        <div className={`min-w-14 flex items-center justify-center ${TypeToBgColor("Script")} ${TypeToBorderColor("Script")}`}>
                            {(() => {
                                const Icon = NODE_INFO.script.icon;
                                return <Icon className={`w-5 h-5 ${NODE_INFO.script.iconColor || ""}`} />;
                            })()}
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

                    {isOrphaned && (
                        <div 
                            className={`absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 transition-opacity ${isNodeHovered || isPlusButtonHovered ? 'opacity-100' : 'opacity-0'}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                openCreateMenu?.(node.nodeId);
                            }}
                            onMouseEnter={() => setIsPlusButtonHovered(true)}
                            onMouseLeave={() => setIsPlusButtonHovered(false)}
                        >
                            <div className="w-6 h-6 rounded-full bg-slate-300 border border-slate-200 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                                +
                            </div>
                        </div>
                    )}
                </div>
            </TooltipTrigger>
            <TooltipContent>
                <p>{NODE_INFO.script.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(ScriptNode);


