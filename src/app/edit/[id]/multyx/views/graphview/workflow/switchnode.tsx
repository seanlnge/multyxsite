"use client";

import { memo, useMemo } from "react";
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor, capitalize } from "../../../utils";
import { useEditor } from "../../../reducer/provider";
import { NODE_INFO } from "../../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

interface SwitchNodeData {
    node: WorkspaceNode<"switch">;
    onNodeClick?: (nodeId: string) => void;
}

function SwitchNode({ data }: { data: SwitchNodeData }) {
    const { node, onNodeClick } = data;
    const { state } = useEditor();
    const switchNode = node.node;

    const expressionPreview = useMemo(() => switchNode.expression, [switchNode.expression]);

    const isIncomplete = !switchNode.expression || (Array.isArray(switchNode.cases) ? switchNode.cases.length === 0 : true);
    const incompleteIssues: string[] = [];
    if (!switchNode.expression) incompleteIssues.push("Expression not set");
    if (!switchNode.cases || switchNode.cases.length === 0) incompleteIssues.push("Add at least one case");
    
    return (
        <Tooltip>
            <TooltipTrigger asChild>
        <div className="relative">
            {/* Main Switch Node */}
            <div
                className={`w-[200px] h-[40px]`}
                onClick={() => onNodeClick?.(node.nodeId)}
            >
                <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />
                
                <div className={`flex flex-row h-full w-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Switch")}`}>
                    {/* Part 1: Node name (left, colored) */}
                    <div className={`min-w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Switch")} ${TypeToBorderColor("Switch")}`}>
                        {(() => {
                            const Icon = NODE_INFO.switch.icon;
                            return <Icon className={`w-5 h-5 ${NODE_INFO.switch.iconColor || ""}`} />;
                        })()}
                    </div>
                    
                    {/* Part 2: Expression preview (10% opacity) */}
                    <div className="flex items-center px-2 bg-indigo-500/10 flex-1 gap-2">
                        {!!expressionPreview && (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-sm border ${TypeToBorderColor("Switch")} ${TypeToBgColor("Switch")} text-black/80 dark:text-white/90 truncate`}>
                                {expressionPreview}
                            </span>
                        )}
                    </div>
                </div>
                {/* Context handle (hidden, non-interactive) */}
                <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
                
                <Handle
                    type="source"
                    position={Position.Bottom}
                    id="case"
                    className="w-3 h-3 bg-indigo-500"
                />
            </div>

            {/* Incomplete warning */}
            {isIncomplete && (
                <div title={incompleteIssues.join(", ")}
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-yellow-400 text-black flex items-center justify-center text-xs font-bold">!
                </div>
            )}
        </div>
            </TooltipTrigger>
            <TooltipContent>
                <p>{NODE_INFO.switch.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(SwitchNode);
