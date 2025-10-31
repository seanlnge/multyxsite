"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { Users, Monitor, SquareFunction, Radio, Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { BasisNode, WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";
import { useEditor } from "../../../reducer/provider";

interface ActionNodeData {
    node: WorkspaceNode<"action">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    edges?: any[];
    onConnect?: (params: any) => void;
    openCreateMenu?: (x: number, y: number, sourceNodeId: string) => void;
    initiatorId?: string;
}

function ActionNode({ data }: { data: ActionNodeData }) {
    const { node, onNodeClick, allNodes = {}, openCreateMenu } = data;
    const { editor } = useEditor();
    const actionNode = node.node;
    
    // Check if handle is orphaned (no "then" connection)
    const isOrphaned = !actionNode.then;
    
    // Get basis node name
    const basisNodeId = actionNode.action.basisNode;
    const basisType = actionNode.action.basisType;
    let basisNodeName = "Unknown";
    if (basisNodeId && allNodes[basisNodeId]) {
        basisNodeName = (allNodes[basisNodeId] as BasisNode).nodeName || basisNodeId;
    }
    
    // Get icon and color based on basis type
    const getIcon = () => {
        switch (basisType) {
            case "team":
                return <Users className="w-5 h-5 text-emerald-200" />;
            case "display":
                return <Monitor className="w-5 h-5 text-amber-200" />;
            case "function":
                return <SquareFunction className="w-5 h-5 text-stone-200" />;
            case "signal":
                return <Radio className="w-5 h-5 text-slate-200" />;
            default:
                return <SquareFunction className="w-5 h-5 text-gray-200" />;
        }
    };
    
    const getBorderColor = () => {
        switch (basisType) {
            case "team":
                return "border-emerald-500";
            case "display":
                return "border-amber-500";
            case "function":
                return "border-stone-500";
            case "signal":
                return "border-slate-400";
            default:
                return "border-gray-500";
        }
    };
    
    const getBgColor = () => {
        switch (basisType) {
            case "team":
                return "bg-emerald-500/50";
            case "display":
                return "bg-amber-500/50";
            case "function":
                return "bg-stone-500/50";
            case "signal":
                return "bg-slate-400/50";
            default:
                return "bg-gray-500/50";
        }
    };
    
    const incompleteIssues: string[] = [];
    if (!basisNodeId || basisNodeId === "") incompleteIssues.push("Basis node not set");
    
    return (
    	<div
    		className={`w-[200px] h-[40px] relative`}
    		onClick={() => onNodeClick?.(node.nodeId)}
    	>
            <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />
            
			<div className={`flex w-full h-full bg-slate-500/10 rounded-lg border-2 ${getBorderColor()}`}>
                {/* Part 1: Node icon (left, colored) */}
                <div className={`min-w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${getBgColor()} ${getBorderColor()}`}>
                    {getIcon()}
                </div>
                
                {/* Part 2: Action display */}
				<div className="flex items-center px-2 flex-1 gap-2">
                    <span className="text-[10px] text-gray-700 dark:text-gray-300 truncate">
                        {node.nodeName}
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

export default memo(ActionNode);

