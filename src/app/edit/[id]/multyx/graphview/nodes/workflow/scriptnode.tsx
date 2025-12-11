"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../utils";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";
import { InlineCodeEditor } from "../../code/code";
import { hasIncomingConnection } from "./workflowUtils";

interface ScriptNodeData {
    node: WorkspaceNode<"script">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (sourceNodeId: string) => void;
}

function ScriptNode({ data }: { data: ScriptNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const scriptNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    const allNodes = (data as any).allNodes ?? {};
    const incoming = hasIncomingConnection(node.nodeId, allNodes);

    const isOrphaned = !scriptNode.then;
    const codeUuid = scriptNode.code?.uuid;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div
                    id="script-node-button"
                    className="relative inline-flex flex-col gap-2 min-w-[200px] max-w-[800px]"
                    onMouseEnter={() => setIsNodeHovered(true)}
                    onMouseLeave={() => setIsNodeHovered(false)}
                    onClick={() => onNodeClick?.(node.nodeId)}
                >
                    <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" style={{ left: 20, visibility: incoming ? "hidden" : "visible" }} />

                    <div className="rounded-lg border-2 border-slate-700 dark:border-slate-300 bg-slate-500/10 shadow-sm overflow-hidden">
                        <div className="flex">
                            {codeUuid ? (
                                <InlineCodeEditor codeUuid={codeUuid} />
                            ) : (
                                <div className="text-xs text-gray-500 dark:text-gray-400">Script code not found</div>
                            )}
                        </div>
                    </div>

                    <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white" style={{ left: 20, visibility: scriptNode.then ? "hidden" : "visible" }} />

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
                            <div className="w-6 h-6 rounded-full bg-slate-300 border border-slate-200 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                                +
                            </div>
                        </div>
                    )}
                </div>
            </TooltipTrigger>
            <TooltipContent>
                <p>{NODE_INFO.script.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(ScriptNode);


