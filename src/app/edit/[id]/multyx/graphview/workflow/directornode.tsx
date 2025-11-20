"use client";

import { memo, useMemo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../utils";
import { useEditor } from "../../reducer/provider";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

interface DirectorNodeData {
    node: WorkspaceNode<"director">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (sourceNodeId: string) => void;
}

function DirectorNode({ data }: { data: DirectorNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const director = node.node;
    const { state } = useEditor();
    const displayName = useMemo(() => state.nodes[director.displayId]?.nodeName ?? "Unassigned", [state.nodes, director.displayId]);
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div className="relative">
                    <div
                        id="director-node-button"
                        className={`w-[200px] h-[40px]`}
                        onClick={() => onNodeClick?.(node.nodeId)}
                        onMouseEnter={() => setIsNodeHovered(true)}
                        onMouseLeave={() => setIsNodeHovered(false)}>
                        <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />

                        <div className={`flex flex-row h-full w-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Director")}`}>
                            <div className={`min-w-14 flex items-center justify-center ${TypeToBgColor("Director")} ${TypeToBorderColor("Director")}`}>
                                {(() => {
                                    const Icon = NODE_INFO.director.icon;
                                    return <Icon className={`w-5 h-5 ${NODE_INFO.director.iconColor ?? ""}`} />;
                                })()}
                            </div>
                            <div className="flex items-center px-2 bg-amber-500/10 flex-1 gap-2 overflow-hidden">
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-sm border ${TypeToBorderColor("Display")} ${TypeToBgColor("Display")} text-black/80 dark:text-white/90 truncate`}>
                                    {displayName}
                                </span>
                            </div>
                        </div>

                        <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-amber-500" />

                        {/* Plus button when then is missing */}
                        {!director.then && (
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
                </div>
            </TooltipTrigger>
            <TooltipContent>
                <p>{NODE_INFO.director.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(DirectorNode);


