"use client";

import { memo, useMemo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";
import { NODE_INFO } from "../../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

interface IfNodeData {
    node: WorkspaceNode<"if">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (sourceNodeId: string) => void;
}

function IfNode({ data }: { data: IfNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const ifNode = node.node;
    const expr = useMemo(() => ifNode.expression || "", [ifNode.expression]);
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);

    return (
        <Tooltip>
            <TooltipTrigger asChild>
        <div className="relative">
            <div className={`w-[200px] h-[40px]`} onClick={() => onNodeClick?.(node.nodeId)}
                onMouseEnter={() => setIsNodeHovered(true)}
                onMouseLeave={() => setIsNodeHovered(false)}>
                <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />

                <div className={`flex flex-row h-full w-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("If")}`}>
                    <div className={`min-w-14 flex items-center justify-center ${TypeToBgColor("If")} ${TypeToBorderColor("If")}`}>
                        {(() => {
                            const Icon = NODE_INFO.if.icon;
                            return <Icon className={`w-5 h-5 ${NODE_INFO.if.iconColor || ""}`} />;
                        })()}
                    </div>
                    <div className="flex items-center px-2 bg-indigo-500/10 flex-1 gap-2 overflow-hidden">
                        {!!expr && (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-sm border ${TypeToBorderColor("If")} ${TypeToBgColor("If")} text-black/80 dark:text-white/90 truncate`}>
                                {expr}
                            </span>
                        )}
                    </div>
                </div>

                <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-indigo-500" />

                {/* Plus button when then is missing */}
                {!ifNode.then && (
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
                <p>{NODE_INFO.if.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(IfNode);


