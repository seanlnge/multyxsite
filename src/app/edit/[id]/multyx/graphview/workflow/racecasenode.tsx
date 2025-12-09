"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../utils";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";
import { hasIncomingConnection } from "./workflowUtils";

interface RaceCaseNodeData {
    node: WorkspaceNode<"raceCase">;
    allNodes: Record<string, WorkspaceNode>;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (sourceNodeId: string) => void;
}

function RaceCaseNode({ data }: { data: RaceCaseNodeData } & NodeProps) {
    const { node, allNodes, openCreateMenu } = data;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    const incoming = hasIncomingConnection(node.nodeId, allNodes);
    
    const functionNode = allNodes[node.node.functionUuid];
    const functionName = (functionNode as WorkspaceNode<"function">)?.nodeName ?? "No Function";
    const isCaseOrphaned = !node.node.then;
    
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div className="w-[160px] h-[40px]"
                    onMouseEnter={() => setIsNodeHovered(true)}
                    onMouseLeave={() => setIsNodeHovered(false)}>
                    <Handle type="target" position={Position.Top} id="case" className="w-3 h-3 bg-white" style={{ left: 20, visibility: incoming ? "hidden" : "visible" }} />
                    
                    <div className={`flex flex-row h-full w-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("RaceCase")}`}>
                        <div className={`w-14 flex items-center justify-center ${TypeToBgColor("RaceCase")}`}>
                            {(() => {
                                const Icon = NODE_INFO.raceCase.icon;
                                return <Icon className={`w-5 h-5 ${NODE_INFO.raceCase.iconColor ?? ""}`} />;
                            })()}
                        </div>
                        <div className="flex items-center px-2 bg-slate-700/50 flex-1">
                            <div className="text-xs text-slate-400 font-medium truncate">
                                {functionName}
                            </div>
                        </div>
                    </div>
                    
                    <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white" style={{ left: 20, visibility: node.node.then ? "hidden" : "visible" }} />
                    
                    {isCaseOrphaned && (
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
                                <Plus className="w-4 h-4 text-gray-700" />
                            </div>
                        </div>
                    )}
                </div>
            </TooltipTrigger>
            <TooltipContent>
                <p>{NODE_INFO.raceCase.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(RaceCaseNode);
