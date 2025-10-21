"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { Braces } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";

interface CallNodeData {
    node: WorkspaceNode<"call">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
}

function CallNode({ data }: NodeProps) {
    const { node, onNodeClick, onHoverCondition, allNodes = {} } = data as unknown as CallNodeData;
    const callNode = node.node as any;
    
    // Get function name
    const functionUuid = callNode.functionUuid;
    let functionName = "No function";
    if (functionUuid && allNodes[functionUuid]) {
        functionName = allNodes[functionUuid].nodeName || functionUuid;
    }
    
    return (
        <div
            className="min-w-[120px] p-3 rounded-l-lg shadow-lg cursor-pointer transition-all hover:shadow-xl bg-orange-500 border-2 border-orange-600"
            onClick={() => onNodeClick?.(node.nodeId)}
            style={{ minHeight: '60px' }}
        >
            <Handle type="target" position={Position.Left} className="w-3 h-3 bg-white" />
            
            <div className="flex items-center h-full">
                {/* Icon */}
                <Braces className="w-5 h-5 text-white mr-2" />
                
                {/* Function name */}
                <div
                    className="bg-orange-500/50 rounded px-2 py-1 text-xs text-white flex-1 truncate cursor-pointer hover:bg-orange-500/70 transition-colors"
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
                    {functionName}
                </div>
            </div>
            
            <Handle type="source" position={Position.Right} className="w-3 h-3 bg-white" />
        </div>
    );
}

export default memo(CallNode);
