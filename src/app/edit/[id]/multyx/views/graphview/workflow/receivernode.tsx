"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { Radio, Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";
import { ContextMenu } from "./contextmenu";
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
        <ContextMenu nodeId={node.nodeId}>
            <div
                className={`w-[200px] h-[40px]`}
                onClick={() => onNodeClick?.(node.nodeId)}
            >
                <div className="flex flex-row h-full bg-slate-500/10 rounded-lg">
                    {/* Part 1: Icon (left, colored) */}
                    <div className={`w-20 min-w-[80px] flex items-center justify-center cursor-pointer rounded-l-lg transition-all hover:shadow-xl ${TypeToBgColor("Receiver")} ${TypeToBorderColor("Receiver")}`}>
                        <Radio className={`w-4 h-4 text-red-200`} />
                    </div>
                    
                    {/* Part 3: Context block (right, slate-500/10) */}
                    <div className="flex items-center px-2 bg-slate-500/10 rounded-r-lg flex-1">
                        <div className="text-xs text-slate-400 font-medium truncate">
                            {receiverNode.context?.name || "Message"}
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
        </ContextMenu>
    );
}

export default memo(ReceiverNode);
