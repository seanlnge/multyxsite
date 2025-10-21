"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Braces, Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor, TypeToTextColor } from "../../utils";
import { CreateMenu } from "./createmenu";

interface CallNodeData {
    node: WorkspaceNode<"call">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    edges?: any[];
    onConnect?: (params: any) => void;
}

function CallNode({ data }: NodeProps) {
    const { node, onNodeClick, onHoverCondition, allNodes = {}, edges = [], onConnect } = data as unknown as CallNodeData;
    const callNode = node.node as any;
    const [showCreateMenu, setShowCreateMenu] = useState(false);
    const [createMenuPosition, setCreateMenuPosition] = useState({ x: 0, y: 0 });
    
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
            className={`min-w-[200px]`}
            onClick={() => onNodeClick?.(node.nodeId)}
            style={{ minHeight: '60px' }}
        >
            <Handle type="target" position={Position.Left} className="w-3 h-3 bg-white" />
            
            <div className="flex flex-col h-full gap-1 bg-slate-500/10 rounded-lg">
                {/* Main node header */}
                <div className={`flex flex-row items-center justify-between p-2 cursor-pointer rounded-t-lg transition-all hover:shadow-xl ${TypeToBgColor("Call")} ${TypeToBorderColor("Call")}`}>
                    <Braces className={`w-4 h-4 text-fuchsia-200`} />
                    <div className={`text-xs text-fuchsia-200 font-header font-semibold`}>Call</div>
                </div>
                
                {/* Function name */}
                <div className="relative flex flex-col gap-1 font-header rounded-b-lg">
                    <div
                        className={`px-2 py-1 text-xs cursor-pointer flex-1 bg-slate-700/50 rounded-b-lg`}
                        onClick={(e) => {
                            e.stopPropagation();
                            onNodeClick?.(node.nodeId);
                        }}
                        onMouseEnter={() => {
                            if (functionUuid && allNodes[functionUuid]) {
                                onHoverCondition?.(functionUuid);
                            }
                        }}
                        onMouseLeave={() => onHoverCondition?.(null)}
                        title={functionName}
                    >
                        <div className={`truncate text-slate-400 font-medium`}>
                            {functionName}
                        </div>
                    </div>
                </div>
            </div>
            
            <Handle type="source" position={Position.Right} className="w-3 h-3 bg-white" />
            
            {/* Plus button for creating new nodes */}
            {!hasIncomingConnections && (
                <div className="absolute -left-3 top-1/2 transform -translate-y-1/2">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            setCreateMenuPosition({ x: rect.right + 5, y: rect.top });
                            setShowCreateMenu(true);
                        }}
                        className="w-6 h-6 bg-blue-500 hover:bg-blue-600 text-white rounded-full flex items-center justify-center shadow-lg transition-colors"
                        title="Create new workflow node"
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                </div>
            )}
            
            {/* Create menu */}
            {showCreateMenu && (
                <CreateMenu
                    x={createMenuPosition.x}
                    y={createMenuPosition.y}
                    sourceNodeId={node.nodeId}
                    onClose={() => setShowCreateMenu(false)}
                    onNodeCreated={(newNodeId) => {
                        // Automatically connect the new node
                        if (onConnect) {
                            onConnect({
                                source: node.nodeId,
                                target: newNodeId,
                                sourceHandle: 'source',
                                targetHandle: 'target'
                            });
                        }
                        setShowCreateMenu(false);
                    }}
                />
            )}
        </div>
    );
}

export default memo(CallNode);
