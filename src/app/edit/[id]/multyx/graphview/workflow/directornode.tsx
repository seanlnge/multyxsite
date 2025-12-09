"use client";

import { memo, useMemo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import DirectorModal from "../../modals/workflow/director";

interface DirectorNodeData {
    node: WorkspaceNode<"director">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (sourceNodeId: string) => void;
}

function DirectorNode({ data }: { data: DirectorNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const director = node.node;
    const { state } = useEditor();
    const displayName = useMemo(() => state.nodes[director.displayId]?.nodeName ?? "display", [state.nodes, director.displayId]);
    const clientExpr = director.sendExpression ?? "Client";
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);

    return (
        <Popover>
            <PopoverTrigger asChild>
                <div className="relative inline-flex">
                    <div
                        id="director-node-button"
                        className={`inline-flex items-center gap-2 rounded-lg ${NODE_INFO.director.bgColor} text-white shadow-md px-4 py-2 font-semibold whitespace-nowrap`}
                        onClick={() => onNodeClick?.(node.nodeId)}
                        onMouseEnter={() => setIsNodeHovered(true)}
                        onMouseLeave={() => setIsNodeHovered(false)}>
                        <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white border border-white/60" style={{ left: 20 }} />

                        <span className="text-[11px] tracking-wide">Send</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{clientExpr}</span>
                        <span className="text-[11px] tracking-wide">to display</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{displayName}</span>

                        <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white border border-amber-200" style={{ left: 20 }} />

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
                                <div className="w-6 h-6 rounded-full bg-white text-amber-700 border border-amber-200 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                                    +
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </PopoverTrigger>
            <PopoverContent className="w-96 max-w-[95vw] p-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg">
                <DirectorModal node={node as WorkspaceNode<"director">} />
            </PopoverContent>
        </Popover>
    );
}

export default memo(DirectorNode);


