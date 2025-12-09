"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../utils";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

interface SwitchCaseNodeData {
    node: WorkspaceNode<"switchCase">;
    openCreateMenu?: (sourceNodeId: string) => void;
}

function SwitchCaseNode({ data }: { data: SwitchCaseNodeData } & NodeProps) {
    const { node, openCreateMenu } = data;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    
    const caseValue = node.node.isDefault ? "Default" : node.node.caseValue ?? "Case";
    const isCaseOrphaned = !node.node.then;
    
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div className="w-[160px] h-[40px]"
                    onMouseEnter={() => setIsNodeHovered(true)}
                    onMouseLeave={() => setIsNodeHovered(false)}>
                    <Handle type="target" position={Position.Top} id="case" className="w-3 h-3 bg-white" style={{ left: 20 }} />
                    
                    <div className={`flex flex-row h-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("SwitchCase")}`}>
                        <div className={`min-w-14 flex items-center justify-center ${TypeToBgColor("SwitchCase")}`}>
                            {(() => {
                                const Icon = NODE_INFO.switchCase.icon;
                                return <Icon className={`w-5 h-5 ${NODE_INFO.switchCase.iconColor ?? ""}`} />;
                            })()}
                        </div>
                        <div className="flex items-center px-2 bg-slate-700/50 flex-1">
                            <div className="text-xs text-slate-400 font-medium truncate">
                                {caseValue}
                            </div>
                        </div>
                    </div>
                    
                    <Handle type="source" position={Position.Bottom} id="body" className="w-3 h-3 bg-white" style={{ left: 120 }} />
                    <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white" style={{ left: 20 }} />
                    
                    { !node.node.body && (
                        <div 
                            className={`absolute bottom-0 left-[120px] -translate-x-1/2 translate-y-1/2 transition-opacity ${isNodeHovered || isPlusButtonHovered ? 'opacity-100' : 'opacity-0'}`}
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

                    {isCaseOrphaned && (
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
                <p>{NODE_INFO.switchCase.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(SwitchCaseNode);
