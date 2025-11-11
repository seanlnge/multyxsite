"use client";

import { useState } from "react";
import { Handle, Position } from "@xyflow/react";
import { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../utils";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

interface SequentialNodeData {
    node: WorkspaceNode<"sequential">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (sourceNodeId: string) => void;
}

export default function SequentialNode({ data }: { data: SequentialNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const sequentialNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div className="relative">
                    {/* Main Sequential Node */}
                    <div
                        className={`w-[120px] h-[40px]`}
                        onClick={() => onNodeClick?.(node.nodeId)}
                        onMouseEnter={() => setIsNodeHovered(true)}
                        onMouseLeave={() => setIsNodeHovered(false)}
                    >
                        <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />
                        
                        <div className={`flex flex-row h-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Sequential")}`}>
                            {/* Part 1: Node icon (left, colored) */}
                            <div className={`w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl rounded-l-md ${TypeToBgColor("Sequential")} ${TypeToBorderColor("Sequential")}`}>
                                {(() => {
                                    const Icon = NODE_INFO.sequential.icon;
                                    return <Icon className={`w-5 h-5 ${NODE_INFO.sequential.iconColor || ""}`} />;
                                })()}
                            </div>
                            
                            {/* Part 2: Label */}
                            <div className="flex items-center px-2 bg-purple-500/10 rounded-r-lg flex-1">
                                <span className="text-[10px] px-1.5 py-0.5 rounded-sm border border-purple-400/40 bg-purple-400/10 text-black/80 dark:text-white/90 truncate">
                                    Sequential
                                </span>
                            </div>
                        </div>
                        
                        {/* Single source handle for connections */}
                        <Handle
                            type="source"
                            position={Position.Bottom}
                            id="case"
                            className="w-3 h-3 bg-purple-500"
                        />

                        {/* Plus button to add steps */}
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
                    </div>
                </div>
            </TooltipTrigger>
            <TooltipContent>
                <p>{NODE_INFO.sequential.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

