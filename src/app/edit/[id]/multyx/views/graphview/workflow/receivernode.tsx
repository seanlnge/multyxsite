"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { Radio, Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";
import { WorkspaceReceiver } from "~/lib/types";

interface ReceiverNodeData {
    node: WorkspaceNode<"receiver">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    openCreateMenu?: (x: number, y: number, sourceNodeId: string) => void;
}

function ReceiverNode({ data }: NodeProps) {
    const { node, onNodeClick, openCreateMenu } = data as unknown as ReceiverNodeData;
    const receiverNode = node.node as WorkspaceReceiver;
    
    // Check if handle is orphaned (no "then" connection)
    const isOrphaned = !receiverNode.then;
    
    return (
        <div
            className={`w-[200px] h-[40px]`}
            onClick={() => onNodeClick?.(node.nodeId)}
        >
            <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />
            
            <div className={`flex flex-row h-full w-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Receiver")}`}>
                {/* Part 1: Node name (left, colored) */}
                <div className={`min-w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Receiver")} ${TypeToBorderColor("Receiver")}`}>
                    <Radio className="w-5 h-5 text-red-200" />
                </div>
                
                {/* Part 3: Context block (right, slate-500/10) */}
                <div className="flex items-center px-2 bg-slate-500/10 flex-1">
                    <div className="text-xs text-slate-400 font-medium truncate">
                        {receiverNode.context?.name || "Message"}
                    </div>
                </div>
            </div>
            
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

export default memo(ReceiverNode);
