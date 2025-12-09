"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import IfModal from "../../modals/workflow/if";
import { hasIncomingConnection } from "./workflowUtils";

interface IfNodeData {
    node: WorkspaceNode<"if">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (sourceNodeId: string, targetNodeId?: string, targetField?: "then" | "body") => void;
}

function IfNode({ data }: { data: IfNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const ifNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    const allNodes = (data as any).allNodes ?? {};
    const incoming = hasIncomingConnection(node.nodeId, allNodes);

    const expression = ifNode.expression ?? "(condition)";

    return (
        <Popover>
            <PopoverTrigger asChild>
                <div className="relative inline-flex" style={{ minWidth: 140 }}>
                    <div
                        className={`inline-flex min-w-[140px] items-center gap-2 rounded-lg ${NODE_INFO.if.bgColor} text-white shadow-md px-4 py-2 font-semibold whitespace-nowrap`}
                        onClick={() => onNodeClick?.(node.nodeId)}
                        onMouseEnter={() => setIsNodeHovered(true)}
                        onMouseLeave={() => setIsNodeHovered(false)}
                    >
                        <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white border border-white/60" style={{ left: 20, visibility: incoming ? "hidden" : "visible" }} />

                        <span className="text-[11px] tracking-wide">If</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{expression}</span>

                        <Handle type="source" position={Position.Bottom} id="body" className="w-3 h-3 bg-white border border-purple-200" style={{ left: 120, visibility: ifNode.body ? "hidden" : "visible" }} />
                        <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white border border-purple-200" style={{ left: 20, visibility: ifNode.then ? "hidden" : "visible" }} />

                        {!ifNode.body && (
                            <div 
                                className={`absolute bottom-0 transition-opacity ${isNodeHovered || isPlusButtonHovered ? 'opacity-100' : 'opacity-0'}`}
                                style={{ left: 120, transform: 'translate(-50%, 50%)' }}
                                title="Create the body for this if node"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    openCreateMenu?.(node.nodeId, undefined, "body");
                                }}
                                onMouseEnter={() => setIsPlusButtonHovered(true)}
                                onMouseLeave={() => setIsPlusButtonHovered(false)}
                            >
                                <div className="w-6 h-6 rounded-full bg-white text-purple-700 border border-purple-200 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                                    +
                                </div>
                            </div>
                        )}

                        {!ifNode.then && (
                            <div 
                                className={`absolute bottom-0 transition-opacity ${isNodeHovered || isPlusButtonHovered ? 'opacity-100' : 'opacity-0'}`}
                                style={{ left: 20, transform: 'translate(-50%, 50%)' }}
                                title="Add a node after this one completes"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    openCreateMenu?.(node.nodeId, undefined, "then");
                                }}
                                onMouseEnter={() => setIsPlusButtonHovered(true)}
                                onMouseLeave={() => setIsPlusButtonHovered(false)}
                            >
                                <div className="w-6 h-6 rounded-full bg-white text-purple-700 border border-purple-200 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                                    +
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </PopoverTrigger>
            <PopoverContent className="w-96 max-w-[95vw] p-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg">
                <IfModal node={node as WorkspaceNode<"if">} />
            </PopoverContent>
        </Popover>
    );
}

export default memo(IfNode);

