"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor, TypeToTextColor } from "../../utils";
import { CreateMenu } from "./createmenu";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

interface CallNodeData {
    node: WorkspaceNode<"call">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    edges?: any[];
    onConnect?: (params: any) => void;
    openCreateMenu?: (sourceNodeId: string) => void;
}

function CallNode({ data }: NodeProps) {
    const { node, onNodeClick, allNodes = {}, openCreateMenu } = data as unknown as CallNodeData;
    const callNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    
    // Check if handle is orphaned (no "then" connection)
    const isOrphaned = !callNode.then;
    
    // Get function name
    const functionUuid = callNode.functionUuid;
    let functionName = "No function";
    if (functionUuid && allNodes[functionUuid]) {
        functionName = (allNodes[functionUuid] as WorkspaceNode<"function">).nodeName || functionUuid;
    }
    const incompleteIssues: string[] = [];
    if (!functionUuid) incompleteIssues.push("Function not set");
    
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
                    
                    <div className={`flex w-full h-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Call")}`}>
                        {/* Part 1: Node name (left, colored) */}
                        <div className={`min-w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Call")} ${TypeToBorderColor("Call")}`}>
                            {(() => {
                                const Icon = NODE_INFO.call.icon;
                                return <Icon className={`w-5 h-5 ${NODE_INFO.call.iconColor || ""}`} />;
                            })()}
                        </div>
                        
                        {/* Part 2: Name and arguments preview (10% opacity) */}
                        <div className="flex items-center px-2 bg-green-500/10 flex-1 gap-2">
                            {functionUuid && allNodes[functionUuid] && (
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-sm border ${TypeToBorderColor("Function")} ${TypeToBgColor("Function")} text-black/80 dark:text-white/90 truncate`}>
                                    {(allNodes[functionUuid] as WorkspaceNode<"function">).nodeName}
                                </span>
                            )}
                        </div>
                    </div>
                    
                    {/* Context handle (hidden, non-interactive) */}
                    <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
                    
                    {/* Incomplete warning */}
                    {(!functionUuid || functionUuid === "") && (
                        <div title={incompleteIssues.join(", ")}
                            className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-yellow-400 text-black flex items-center justify-center text-xs font-bold">
                            !
                        </div>
                    )}
                    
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
                <p>{NODE_INFO.call.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(CallNode);
