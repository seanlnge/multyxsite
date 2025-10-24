"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Braces, Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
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
    const { node, onNodeClick, onHoverCondition, allNodes = {}, edges = [], onConnect, openCreateMenu } = data as unknown as CallNodeData;
    const callNode = node.node as any;
    const [showCreateMenu, setShowCreateMenu] = useState(false);
    const [createMenuPosition, setCreateMenuPosition] = useState({ x: 0, y: 0 });
    
    // Check if handle is orphaned (no "then" connection)
    const isOrphaned = !callNode.then;
    
    // Get function name
    const functionUuid = callNode.functionUuid;
    let functionName = "No function";
    if (functionUuid && allNodes[functionUuid]) {
        functionName = allNodes[functionUuid].nodeName || functionUuid;
    }
    
    // Check if this node has incoming connections
    const hasIncomingConnections = edges.some((edge: any) => edge.target === node.nodeId);
    
    return (
        <div
            className={`w-[200px] h-[40px]`}
            onClick={() => onNodeClick?.(node.nodeId)}
        >
            <Handle type="target" position={Position.Top} className="w-3 h-3 bg-white" />
            
            <div className="flex flex-row h-full bg-slate-500/10 rounded-lg">
                {/* Part 1: Function name (left, colored) */}
                <div className={`w-20 min-w-[80px] flex items-center justify-center cursor-pointer rounded-l-lg transition-all hover:shadow-xl ${TypeToBgColor("Call")} ${TypeToBorderColor("Call")}`}>
                    <div className="text-xs text-green-200 font-medium truncate">
                        {functionName}
                    </div>
                </div>
                
                {/* Part 2: Arguments preview (10% opacity) */}
                <div className="flex items-center px-2 bg-green-500/10 rounded-r-lg flex-1">
                    <div className="text-xs text-slate-400 font-medium truncate">
                        {callNode.arguments?.length || 0} args
                    </div>
                </div>
                
                {/* Part 3: Context block */}
                <div className="flex items-center px-2 bg-slate-500/10 rounded-r-lg flex-1">
                    <div className="text-xs text-slate-400 font-medium truncate">
                        {callNode.context?.name || "Result"}
                    </div>
                </div>
            </div>
            
            {isOrphaned ? (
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
            ) : (
                <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-white" />
            )}
        </div>
    );
}

export default memo(CallNode);
