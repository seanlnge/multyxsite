"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { Timer } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";

interface RaceNodeData {
    node: WorkspaceNode<"race">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
}

function RaceNode({ data }: NodeProps) {
    const { node, onNodeClick, onHoverCondition } = data as unknown as RaceNodeData;
    const raceNode = node.node as any;
    const functions = raceNode.functions || [];
    
    return (
        <div
            className="min-w-[180px] p-3 rounded-l-lg shadow-lg cursor-pointer transition-all hover:shadow-xl bg-emerald-500 border-2 border-emerald-600"
            onClick={() => onNodeClick?.(node.nodeId)}
            style={{ minHeight: '80px' }}
        >
            <Handle type="target" position={Position.Left} className="w-3 h-3 bg-white" />
            
            <div className="flex flex-col h-full">
                {/* Main node header */}
                <div className="flex items-center gap-2 mb-2">
                    <Timer className="w-5 h-5 text-white" />
                    <span className="text-white font-semibold">Race</span>
                </div>
                
                {/* Racing conditions */}
                <div className="flex flex-col gap-1 flex-1">
                    {functions.length === 0 ? (
                        <div className="text-emerald-100 text-xs">No functions</div>
                    ) : (
                        functions.map((func: any, index: number) => {
                            const functionNode = data.node as any; // We need access to all nodes to get function name
                            const functionName = func.functionUuid || `Function ${index + 1}`;
                            
                            return (
                                <div
                                    key={index}
                                    className="bg-emerald-500/50 rounded px-2 py-1 text-xs text-white cursor-pointer hover:bg-emerald-500/70 transition-colors"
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
                                    <div className="truncate max-w-[120px]" title={functionName}>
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
        </div>
    );
}

export default memo(RaceNode);
