"use client";

import { memo, useMemo } from "react";
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";
import { NODE_INFO } from "../../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

interface LoopNodeData {
    node: WorkspaceNode<"loop">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (x: number, y: number, sourceNodeId: string) => void;
}

function LoopNode({ data }: { data: LoopNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const loop = node.node;
    const expr = useMemo(() => loop.iterableExpression || "", [loop.iterableExpression]);
    const ctx = useMemo(() => loop.context, [loop.context]);

    return (
        <Tooltip>
            <TooltipTrigger asChild>
        <div className="relative">
            <div className={`w-[200px] h-[40px]`} onClick={() => onNodeClick?.(node.nodeId)}>
                <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />

                <div className={`flex flex-row h-full w-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Loop")}`}>
                    <div className={`min-w-14 flex items-center justify-center ${TypeToBgColor("Loop")} ${TypeToBorderColor("Loop")}`}>
                        {(() => {
                            const Icon = NODE_INFO.loop.icon;
                            return <Icon className={`w-5 h-5 ${NODE_INFO.loop.iconColor || ""}`} />;
                        })()}
                    </div>
                    <div className="flex items-center px-2 bg-orange-500/10 flex-1 gap-2 overflow-hidden">
                        {!!expr && (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-sm border ${TypeToBorderColor("Loop")} ${TypeToBgColor("Loop")} text-black/80 dark:text-white/90 truncate`}>
                                {expr}
                            </span>
                        )}
                    </div>
                </div>

                {/* Body output (colored, left bottom) */}
                <Handle type="source" position={Position.Bottom} id="body" className="w-3 h-3 bg-orange-500 absolute left-1/4 translate-x-1/2" />
                {/* After output (white, right bottom) */}
                <Handle type="source" position={Position.Bottom} id="after" className="w-3 h-3 bg-white absolute right-1/4 translate-x-1/2" />

                {/* Plus button logic: if no body, show on left; if no then, show on right; if both exist, no plus button */}
                {!loop.body && !loop.then && (
                    <div 
                        className="absolute bottom-0 left-1/4 translate-x-1/2 translate-y-1/2"
                        onClick={(e) => {
                            e.stopPropagation();
                            const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
                            openCreateMenu?.(rect.left + rect.width / 2, rect.bottom, node.nodeId);
                        }}
                    >
                        <div className="w-6 h-6 rounded-full bg-slate-300 border border-slate-200 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                            +
                        </div>
                    </div>
                )}
                {loop.body && !loop.then && (
                    <div 
                        className="absolute bottom-0 right-1/4 -translate-x-1/2 translate-y-1/2"
                        onClick={(e) => {
                            e.stopPropagation();
                            const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
                            openCreateMenu?.(rect.left + rect.width / 2, rect.bottom, node.nodeId);
                        }}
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
                <p>{NODE_INFO.loop.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(LoopNode);


