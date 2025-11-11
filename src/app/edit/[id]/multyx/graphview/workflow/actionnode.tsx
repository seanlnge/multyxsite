"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { BasisNodeType, WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../utils";
import { useEditor } from "../../reducer/provider";
import { NODE_INFO, getNodeInfo } from "../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

interface ActionNodeData {
    node: WorkspaceNode<"action">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    edges?: any[];
    onConnect?: (params: any) => void;
    openCreateMenu?: (sourceNodeId: string) => void;
    initiatorId?: string;
}

function ActionNode({ data }: { data: ActionNodeData }) {
    const { node, onNodeClick, allNodes = {}, openCreateMenu } = data;
    const { editor } = useEditor();
    const actionNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    
    // Check if handle is orphaned (no "then" connection)
    const isOrphaned = !actionNode.then;
    
    // Get basis node name
    const basisNodeId = actionNode.action.basisNode;
    const basisType = actionNode.action.basisType;
    let basisNodeName = "Unknown";
    if (basisNodeId && allNodes[basisNodeId]) {
        basisNodeName = (allNodes[basisNodeId] as WorkspaceNode<BasisNodeType>).nodeName || basisNodeId;
    }
    
    // Get icon and color based on basis type
    const getIcon = () => {
        const nodeInfo = getNodeInfo(basisType);
        const Icon = nodeInfo.icon;
        return <Icon className={`w-5 h-5 ${nodeInfo.iconColor || ""}`} />;
    };
    
    const getBorderColor = () => {
        return getNodeInfo(basisType).borderColor;
    };
    
    const getBgColor = () => {
        return getNodeInfo(basisType).bgColor;
    };
    
    const incompleteIssues: string[] = [];
    if (!basisNodeId || basisNodeId === "") incompleteIssues.push("Basis node not set");
    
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
                    
                    <div className={`flex w-full h-full bg-slate-500/10 rounded-lg border-2 ${getBorderColor()}`}>
                        {/* Part 1: Node icon (left, colored) */}
                        <div className={`min-w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${getBgColor()} ${getBorderColor()}`}>
                            {getIcon()}
                        </div>
                        
                        {/* Part 2: Action display */}
                        <div className="flex items-center px-2 bg-cyan-500/10 flex-1 gap-2">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-sm border ${getBorderColor()} ${getBgColor()} text-black/80 dark:text-white/90 truncate`}>
                                {actionNode.action.actionType}
                            </span>
                        </div>
                    </div>
                    
                    {/* Context handle (if context exists) */}
                    {actionNode.context && (
                        <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
                    )}
                    
                    {/* Incomplete warning */}
                    {(!basisNodeId || basisNodeId === "") && (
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
                <p>{NODE_INFO.action.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(ActionNode);