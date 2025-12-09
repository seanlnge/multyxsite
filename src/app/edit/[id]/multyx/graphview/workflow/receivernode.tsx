"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import ReceiverModal from "../../modals/workflow/receive";
import { hasIncomingConnection } from "./workflowUtils";

interface ReceiverNodeData {
    node: WorkspaceNode<"receiver">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    openCreateMenu?: (sourceNodeId: string) => void;
}

function ReceiverNode({ data }: NodeProps) {
    const { node, onNodeClick, openCreateMenu } = data as unknown as ReceiverNodeData;
    const receiverNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    const allNodes = (data as any).allNodes ?? {};
    const incoming = hasIncomingConnection(node.nodeId, allNodes);
    
    const isOrphaned = !receiverNode.then;
    const signalName = receiverNode.signalName || "signal";
    const receiverData = receiverNode.context?.name;
    const clientName = receiverNode.clientContext?.name || "Client";

    return (
        <Popover>
            <PopoverTrigger asChild>
                <div
                    id="receiver-node-button"
                    className="relative inline-flex"
                    onClick={() => onNodeClick?.(node.nodeId)}
                    onMouseEnter={() => setIsNodeHovered(true)}
                    onMouseLeave={() => setIsNodeHovered(false)}
                >
                    <div className={`inline-flex items-center gap-2 rounded-lg ${NODE_INFO.receiver.bgColor} text-white shadow-md px-4 py-2 font-semibold whitespace-nowrap`}>
                        <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white border border-white/60" style={{ left: 20, visibility: incoming ? "hidden" : "visible" }} />
                        
                        <span className="text-[11px] tracking-wide">When</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{clientName}</span>
                        <span className="text-[11px] tracking-wide">sends</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{signalName}</span>
                        {receiverData && (
                            <>
                                <span className="text-[11px] tracking-wide">with</span>
                                <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{receiverData}</span>
                            </>
                        )}

                        <Handle type="source" position={Position.Right} id="clientContext" className="invisible pointer-events-none" />
                        <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
                        <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white border border-red-200" style={{ left: 20, visibility: receiverNode.then ? "hidden" : "visible" }} />
                        
                        {isOrphaned && (
                            <div 
                                className={`absolute bottom-0 transition-opacity ${isNodeHovered || isPlusButtonHovered ? 'opacity-100' : 'opacity-0'}`}
                                style={{ left: 20, transform: 'translate(-50%, 50%)' }}
                                title="Add a node after this one completes"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    openCreateMenu?.(node.nodeId);
                                }}
                                onMouseEnter={() => setIsPlusButtonHovered(true)}
                                onMouseLeave={() => setIsPlusButtonHovered(false)}
                            >
                                <div className="w-6 h-6 rounded-full bg-white text-red-600 border border-red-200 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                                    <Plus className="w-4 h-4 text-red-700" />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </PopoverTrigger>
            <PopoverContent className="w-96 max-w-[95vw] p-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg">
                <ReceiverModal node={node as WorkspaceNode<"receiver">} />
            </PopoverContent>
        </Popover>
    );
}

export default memo(ReceiverNode);
