"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Braces, Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { BasisNode, WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor, TypeToTextColor } from "../../../utils";
import { CreateMenu } from "./createmenu";

interface CallNodeData {
    node: WorkspaceNode<"call">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    edges?: any[];
    onConnect?: (params: any) => void;
    openCreateMenu?: (x: number, y: number, sourceNodeId: string) => void;
}

function CallNode({ data }: NodeProps) {
    const { node, onNodeClick, allNodes = {}, openCreateMenu } = data as unknown as CallNodeData;
    const callNode = node.node;
    
    // Check if handle is orphaned (no "then" connection)
    const isOrphaned = !callNode.then;
    
    // Get function name
    const functionUuid = callNode.functionUuid;
    let functionName = "No function";
    if (functionUuid && allNodes[functionUuid]) {
        functionName = (allNodes[functionUuid] as BasisNode).nodeName || functionUuid;
    }
    const incompleteIssues: string[] = [];
    if (!functionUuid) incompleteIssues.push("Function not set");
    
    return (
    	<div
    		className={`w-[200px] h-[40px] relative`}
    		onClick={() => onNodeClick?.(node.nodeId)}
    	>
            <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />
            
			<div className={`flex w-full h-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Call")}`}>
                {/* Part 1: Node name (left, colored) */}
                <div className={`min-w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Call")} ${TypeToBorderColor("Call")}`}>
                    <Braces className="w-5 h-5 text-green-200" />
                </div>
                
                {/* Part 2: Name and arguments preview (10% opacity) */}
				<div className="flex items-center px-2 bg-green-500/10 flex-1 gap-2">
					{functionUuid && allNodes[functionUuid] && (
						<span className={`text-[10px] px-1.5 py-0.5 rounded-sm border ${TypeToBorderColor("Function")} ${TypeToBgColor("Function")} text-black/80 dark:text-white/90 truncate`}>
							{(allNodes[functionUuid] as BasisNode).nodeName}
						</span>
					)}
                </div>
                
                {/* Part 3: Context block */}
                <div className="flex items-center px-2 bg-slate-500/10">
                    <div className="text-xs text-slate-400 font-medium truncate">
                        {callNode.context?.name || "Result"}
                    </div>
                </div>
            </div>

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
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2"
                    onClick={(e) => {
                        e.stopPropagation();
                        if (openCreateMenu) {
                            const rect = e.currentTarget.getBoundingClientRect();
                            openCreateMenu(rect.left + rect.width / 2, rect.bottom, node.nodeId);
                        }
                    }}
                >
                    <div className="w-6 h-6 rounded-full bg-m-white/50 flex items-center justify-center cursor-pointer opacity-0 hover:opacity-100 transition-opacity">
                        <Plus className="w-4 h-4 text-m-black" />
                    </div>
                </div>
            )}
        </div>
    );
}

export default memo(CallNode);
