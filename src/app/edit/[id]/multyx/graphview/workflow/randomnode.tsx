"use client";

import { useState } from "react";
import { Handle, Position } from "@xyflow/react";
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../utils";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";
import { hasIncomingConnection } from "./workflowUtils";

interface RandomNodeData {
    node: WorkspaceNode<"random">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (sourceNodeId: string) => void;
}

export default function RandomNode({ data }: { data: RandomNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const randomNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    const allNodes = (data as any).allNodes ?? {};
    const incoming = hasIncomingConnection(node.nodeId, allNodes);

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div className="relative">
                    {/* Main Race Node */}
                    <div
                        className={`w-[120px] h-[40px]`}
                        onClick={() => onNodeClick?.(node.nodeId)}
                        onMouseEnter={() => setIsNodeHovered(true)}
                        onMouseLeave={() => setIsNodeHovered(false)}
                    >
                        <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" style={{ left: 20, visibility: incoming ? "hidden" : "visible" }} />
                        
                        <div className={`flex flex-row h-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Random")}`}>
                            {/* Part 1: Node name (left, colored) */}
                            <div className={`w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Random")} ${TypeToBorderColor("Random")}`}>
                                {(() => {
                                    const Icon = NODE_INFO.random.icon;
                                    return <Icon className={`w-5 h-5 ${NODE_INFO.random.iconColor ?? ""}`} />;
                                })()}
                            </div>
                            
                            {/* Part 3: Context block (milliseconds) */}
                            <div className="flex items-center px-2 bg-teal-500/10 rounded-r-lg flex-1">
                                <div className="text-xs text-slate-400 font-medium truncate">Randomizer</div>
                            </div>
                        </div>
                        
                        {/* Single source handle for case connections */}
                        <Handle
                            type="source"
                            position={Position.Bottom}
                            id="case"
                            className="w-3 h-3 bg-teal-500"
                            style={{ left: 20, visibility: (randomNode.cases?.length ?? 0) > 0 ? "hidden" : "visible" }}
                        />

                        {/* Plus button if no cases */}
                        {(!randomNode.cases || randomNode.cases.length === 0) && (
                            <div 
                                className={`absolute bottom-0 transition-opacity ${isNodeHovered || isPlusButtonHovered ? 'opacity-100' : 'opacity-0'}`}
                                style={{ left: 20, transform: 'translate(-50%, 50%)' }}
                                title="Add a node after this one completes"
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
                </div>
            </TooltipTrigger>
            <TooltipContent>
                <p>{NODE_INFO.random.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}