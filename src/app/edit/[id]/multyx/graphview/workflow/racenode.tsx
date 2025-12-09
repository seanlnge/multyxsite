"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../utils";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";
import { hasIncomingConnection } from "./workflowUtils";

interface RaceNodeData {
    node: WorkspaceNode<"race">;
    onNodeClick?: (nodeId: string) => void;
}

function RaceNode({ data }: { data: RaceNodeData }) {
    const { node, onNodeClick } = data;
    const allNodes = (data as any).allNodes ?? {};
    const incoming = hasIncomingConnection(node.nodeId, allNodes);
    
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div className="relative">
                    {/* Main Race Node */}
                    <div
                        className={`w-[200px] h-[40px]`}
                        onClick={() => onNodeClick?.(node.nodeId)}
                    >
                        <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" style={{ left: 20, visibility: incoming ? "hidden" : "visible" }} />
                        
                        <div className={`flex flex-row h-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Race")}`}>
                            {/* Part 1: Node name (left, colored) */}
                            <div className={`w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Race")} ${TypeToBorderColor("Race")}`}>
                                {(() => {
                                    const Icon = NODE_INFO.race.icon;
                                    return <Icon className={`w-5 h-5 ${NODE_INFO.race.iconColor ?? ""}`} />;
                                })()}
                            </div>
                        </div>
                        
                        {/* Context handle (hidden, non-interactive) */}
                        <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
                        
                        {/* Single source handle for case connections */}
                        <Handle
                            type="source"
                            position={Position.Bottom}
                            id="case"
                            className="w-3 h-3 bg-orange-500"
                            style={{ left: 20, visibility: (node.node.cases?.length ?? 0) > 0 ? "hidden" : "visible" }}
                        />
                    </div>
                </div>
            </TooltipTrigger>
            <TooltipContent>
                <p>{NODE_INFO.race.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(RaceNode);
