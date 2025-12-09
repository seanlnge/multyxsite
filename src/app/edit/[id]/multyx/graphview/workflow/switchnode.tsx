"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import SwitchModal from "../../modals/workflow/switch";

interface SwitchNodeData {
    node: WorkspaceNode<"switch">;
    onNodeClick?: (nodeId: string) => void;
}

function SwitchNode({ data }: { data: SwitchNodeData }) {
    const { node, onNodeClick } = data;
    const switchNode = node.node;

    const isIncomplete = !switchNode.expression || (Array.isArray(switchNode.cases) ? switchNode.cases.length === 0 : true);
    const incompleteIssues: string[] = [];
    if (!switchNode.expression) incompleteIssues.push("Expression not set");
    if (!switchNode.cases || switchNode.cases.length === 0) incompleteIssues.push("Add at least one case");

    const expression = switchNode.expression ?? "(expression)";
    const caseCount = switchNode.cases?.length ?? 0;
    
    return (
        <Popover>
            <PopoverTrigger asChild>
                <div className="relative inline-flex" style={{ minWidth: 140 }}>
                    <div
                        className={`inline-flex min-w-[140px] items-center gap-2 rounded-lg ${NODE_INFO.switch.bgColor} text-white shadow-md px-4 py-2 font-semibold whitespace-nowrap`}
                        onClick={() => onNodeClick?.(node.nodeId)}
                    >
                        <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white border border-white/60" style={{ left: 20 }} />
                        
                        <span className="text-[11px] tracking-wide">Switch on</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{expression}</span>
                        <span className="text-[11px] tracking-wide">cases:</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{caseCount}</span>

                        <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
                        
                        <Handle
                            type="source"
                            position={Position.Bottom}
                            id="case"
                            className="w-3 h-3 bg-white border border-indigo-200"
                            style={{ left: 120 }}
                        />
                    </div>

                    {isIncomplete && (
                        <div title={incompleteIssues.join(", ")}
                            className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-yellow-400 text-black flex items-center justify-center text-xs font-bold">
                            !
                        </div>
                    )}
                </div>
            </PopoverTrigger>
            <PopoverContent className="w-96 max-w-[95vw] p-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg">
                <SwitchModal node={node as WorkspaceNode<"switch">} />
            </PopoverContent>
        </Popover>
    );
}

export default memo(SwitchNode);
