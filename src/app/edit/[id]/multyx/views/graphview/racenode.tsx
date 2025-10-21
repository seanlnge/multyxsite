"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Timer, Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor, TypeToTextColor } from "../../utils";
import { CreateMenu } from "./createmenu";

interface RaceNodeData {
    node: WorkspaceNode<"race">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    edges?: any[];
    onConnect?: (params: any) => void;
}

function RaceNode({ data }: NodeProps) {
    const { node, onNodeClick, onHoverCondition, edges = [], onConnect } = data as unknown as RaceNodeData;
    const raceNode = node.node as any;
    const functions = raceNode.functions || [];
    const [showCreateMenu, setShowCreateMenu] = useState(false);
    const [createMenuPosition, setCreateMenuPosition] = useState({ x: 0, y: 0 });
    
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
                <div className={`flex flex-row items-center justify-between p-2 cursor-pointer rounded-t-lg transition-all hover:shadow-xl ${TypeToBgColor("Race")} ${TypeToBorderColor("Race")}`}>
                    <Timer className={`w-4 h-4 text-fuchsia-200`} />
                    <div className={`text-xs text-fuchsia-200 font-header font-semibold`}>Race</div>
                </div>
                
                {/* Racing conditions */}
                <div className="relative flex flex-col gap-1 font-header rounded-b-lg">
                    {functions.length === 0 ? (
                        <div className={`text-${TypeToTextColor("Race")} text-xs`}>No functions</div>
                    ) : (
                        functions.map((func: any, index: number) => {
                            const functionNode = data.node as any; // We need access to all nodes to get function name
                            const functionName = func.functionUuid || `Function ${index + 1}`;
                            
                            return (
                                <div
                                    key={index}
                                    className={`px-2 py-1 text-xs cursor-pointer flex-1 bg-slate-700/50 ${index === functions.length - 1 ? "rounded-b-lg" : ""}`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        // TODO: Open function node modal
                                    }}
                                    onMouseEnter={() => {
                                        if (func.actionUuid) {
                                            onHoverCondition?.(func.actionUuid);
                                        }
                                    }}
                                    onMouseLeave={() => onHoverCondition?.(null)}
                                >
                                    <div className={`truncate text-slate-400 font-medium`} title={functionName}>
                                        {functionName}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
            
            {/* Source handles for each racing condition */}
            {functions.map((func: any, index: number) => (
                <Handle
                    key={`source-${index}`}
                    type="source"
                    position={Position.Right}
                    id={`race-${index}`}
                    className="w-3 h-3 bg-white"
                    style={{ top: `${20 + index * 40}px` }}
                />
            ))}
            
            {/* Default source handle if no functions */}
            {functions.length === 0 && (
                <Handle type="source" position={Position.Right} className="w-3 h-3 bg-white" />
            )}
            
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

export default memo(RaceNode);
