"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { GitBranch } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";

interface SwitchNodeData {
    node: WorkspaceNode<"switch">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
}

function SwitchNode({ data }: NodeProps) {
    const { node, onNodeClick, onHoverCondition } = data as unknown as SwitchNodeData;
    const switchNode = node.node as any;
    const cases = switchNode.cases || [];
    
    return (
        <div
            className="min-w-[180px] p-3 rounded-l-lg shadow-lg cursor-pointer transition-all hover:shadow-xl bg-blue-600 border-2 border-blue-700"
            onClick={() => onNodeClick?.(node.nodeId)}
            style={{ minHeight: '80px' }}
        >
            <Handle type="target" position={Position.Left} className="w-3 h-3 bg-white" />
            
            <div className="flex flex-col h-full">
                {/* Main node header */}
                <div className="flex items-center gap-2 mb-2">
                    <GitBranch className="w-5 h-5 text-white" />
                    <span className="text-white font-semibold">Switch</span>
                </div>
                
                {/* Switch cases */}
                <div className="flex flex-col gap-1 flex-1">
                    {cases.length === 0 ? (
                        <div className="text-blue-100 text-xs">No cases</div>
                    ) : (
                        cases.map((caseItem: any, index: number) => {
                            return (
                                <div
                                    key={index}
                                    className="bg-blue-500/50 rounded px-2 py-1 text-xs text-white cursor-pointer hover:bg-blue-500/70 transition-colors"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onNodeClick?.(node.nodeId);
                                    }}
                                    onMouseEnter={() => {
                                        if (caseItem.actionUuid) {
                                            onHoverCondition?.(caseItem.actionUuid);
                                        }
                                    }}
                                    onMouseLeave={() => onHoverCondition?.(null)}
                                >
                                    <div className="truncate max-w-[120px]" title={caseItem.value}>
                                        {caseItem.value}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
                
                {/* Default case indicator */}
                {switchNode.defaultAction && (
                    <div className="text-blue-100 text-xs mt-1">
                        Default: Yes
                    </div>
                )}
            </div>
            
            {/* Source handles for each case */}
            {cases.map((caseItem: any, index: number) => (
                <Handle
                    key={`source-${index}`}
                    type="source"
                    position={Position.Right}
                    id={`switch-${index}`}
                    className="w-3 h-3 bg-white"
                    style={{ top: `${20 + index * 40}px` }}
                />
            ))}
            
            {/* Default source handle if has default action */}
            {switchNode.defaultAction && (
                <Handle
                    type="source"
                    position={Position.Right}
                    id="switch-default"
                    className="w-3 h-3 bg-white"
                    style={{ top: `${20 + cases.length * 40}px` }}
                />
            )}
            
            {/* Default source handle if no cases and no default */}
            {cases.length === 0 && !switchNode.defaultAction && (
                <Handle type="source" position={Position.Right} className="w-3 h-3 bg-white" />
            )}
        </div>
    );
}

export default memo(SwitchNode);
