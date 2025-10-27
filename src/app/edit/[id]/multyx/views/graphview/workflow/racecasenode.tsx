"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { Timer, Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";

interface RaceCaseNodeData {
    node: WorkspaceNode<"raceCase">;
    allNodes: Record<string, WorkspaceNode>;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (x: number, y: number, sourceNodeId: string) => void;
    edges?: any[];
}

function RaceCaseNode({ data }: { data: RaceCaseNodeData } & NodeProps) {
    const { node, allNodes, onNodeClick, openCreateMenu, edges = [] } = data;
    
    const functionNode = allNodes[node.node.functionUuid];
    const functionName = (functionNode as WorkspaceNode<"function">)?.nodeName || "No Function";
    const isCaseOrphaned = !node.node.then;
    
    // Check if this node has incoming connections
    const hasIncomingConnections = edges.some((edge: any) => edge.target === node.nodeId);
    
    return (
        <div className="w-[160px] h-[40px]">
            <Handle type="target" position={Position.Top} id="case" className="w-3 h-3 bg-white" />
            
            <div className="flex flex-row h-full bg-slate-500/10 rounded-lg border-2 border-orange-500/50">
                <div className="w-20 min-w-[80px] flex items-center justify-center bg-orange-500/20 rounded-l-lg">
                    <Timer className="w-5 h-5 text-orange-200" />
                </div>
                <div className="flex items-center px-2 bg-slate-700/50 rounded-r-lg flex-1">
                    <div className="text-xs text-slate-400 font-medium truncate">
                        {functionName}
                    </div>
                </div>
            </div>
            
            <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white" />
            
            {isCaseOrphaned && (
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

export default memo(RaceCaseNode);
