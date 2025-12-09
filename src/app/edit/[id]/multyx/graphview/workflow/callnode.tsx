"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import CallModal from "../../modals/workflow/call";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { hasIncomingConnection } from "./workflowUtils";

interface CallNodeData {
    node: WorkspaceNode<"call">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    openCreateMenu?: (sourceNodeId: string) => void;
}

function CallNode({ data }: NodeProps) {
    const { node, onNodeClick, allNodes = {}, openCreateMenu } = data as unknown as CallNodeData;
    const callNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    const incoming = hasIncomingConnection(node.nodeId, allNodes);
    
    const isOrphaned = !callNode.then;
    const functionUuid = callNode.functionUuid;
    const incompleteIssues: string[] = [];
    if (!functionUuid) incompleteIssues.push("Function not set");

    const funcName = functionUuid && allNodes[functionUuid] ? (allNodes[functionUuid] as WorkspaceNode<"function">).nodeName : "function";
    const args = callNode.arguments?.map(arg => arg.value || arg.name || "").filter(Boolean) ?? [];
    const argsText = args.join(", ");
    const contextName = callNode.context?.name;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <div
                    className="relative inline-flex"
                    onClick={() => onNodeClick?.(node.nodeId)}
                    onMouseEnter={() => setIsNodeHovered(true)}
                    onMouseLeave={() => setIsNodeHovered(false)}
                >
                    <div className={`inline-flex items-center gap-2 rounded-lg ${NODE_INFO.call.bgColor} text-white shadow-md px-4 py-2 font-semibold whitespace-nowrap`}>
                        <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white border border-white/60" style={{ left: 20, visibility: incoming ? "hidden" : "visible" }} />

                        <span className="text-[11px] tracking-wide">Call</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{funcName}({argsText})</span>
                        {contextName && (
                            <>
                                <span className="text-[11px] tracking-wide">and store result to</span>
                                <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{contextName}</span>
                            </>
                        )}

                        <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
                        <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white border border-green-200" style={{ left: 20, visibility: callNode.then ? "hidden" : "visible" }} />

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
                                <div className="w-6 h-6 rounded-full bg-white text-green-700 border border-green-200 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                                    <Plus className="w-4 h-4" />
                                </div>
                            </div>
                        )}

                        {(!functionUuid || functionUuid === "") && (
                            <div title={incompleteIssues.join(", ")}
                                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-yellow-400 text-black flex items-center justify-center text-xs font-bold">
                                !
                            </div>
                        )}
                    </div>
                </div>
            </PopoverTrigger>
            <PopoverContent className="w-96 max-w-[95vw] p-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg">
                <CallModal node={node as WorkspaceNode<"call">} />
            </PopoverContent>
        </Popover>
    );
}

export default memo(CallNode);
