"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../utils";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

interface ReceiverNodeData {
    node: WorkspaceNode<"receiver">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    openCreateMenu?: (sourceNodeId: string) => void;
}

function ReceiverNode({ data }: NodeProps) {
    const { node, onNodeClick, openCreateMenu } = data as unknown as ReceiverNodeData;
    const receiverNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    
    // Check if handle is orphaned (no "then" connection)
    const isOrphaned = !receiverNode.then;
    
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div
                    id="receiver-node-button"
                    className={`w-[200px] h-[40px]`}
                    onClick={() => onNodeClick?.(node.nodeId)}
                    onMouseEnter={() => setIsNodeHovered(true)}
                    onMouseLeave={() => setIsNodeHovered(false)}
                >
                    <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />
                    
                    <div className={`flex flex-row h-full w-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Receiver")}`}>
                        {/* Part 1: Node name (left, colored) */}
                        <div className={`min-w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Receiver")} ${TypeToBorderColor("Receiver")}`}>
                            {(() => {
                                const Icon = NODE_INFO.receiver.icon;
                                return <Icon className={`w-5 h-5 ${NODE_INFO.receiver.iconColor ?? ""}`} />;
                            })()}
                        </div>
                        
                        {/* Part 2: Node name display */}
                        <div className="flex items-center px-2 bg-blue-500/10 flex-1 gap-2">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-sm border ${TypeToBorderColor("Receiver")} ${TypeToBgColor("Receiver")} text-black/80 dark:text-white/90 truncate max-w-[100px]`}>
                                {node.nodeName}
                            </span>
                            {receiverNode.signalName && (
                                <span className="text-[9px] px-1 py-0.5 rounded-sm bg-slate-500/20 text-slate-700 dark:text-slate-300 truncate max-w-[80px]">
                                    {receiverNode.signalName}
                                </span>
                            )}
                        </div>
                    </div>
                    
                    {/* Client context handle (hidden, non-interactive) */}
                    <Handle type="source" position={Position.Right} id="clientContext" className="invisible pointer-events-none" />
                    
                    {/* Signal context handle (hidden, non-interactive) */}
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
                                <Plus className="w-4 h-4 text-gray-700" />
                            </div>
                        </div>
                    )}
                </div>
            </TooltipTrigger>
            <TooltipContent>
                <p>{NODE_INFO.receiver.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(ReceiverNode);
