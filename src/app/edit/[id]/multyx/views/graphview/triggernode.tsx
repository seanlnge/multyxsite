"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { Clapperboard, Plus, Minus, Ampersand, Ampersands, Tally2 } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor, TypeToTextColor } from "../../utils";

interface TriggerNodeData {
    node: WorkspaceNode<"trigger">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
}

interface ParsedCondition {
    nodeName: string;
    event: string;
    connector: 'and' | 'or' | null;
}

function TriggerNode({ data }: NodeProps) {
    const { node, onNodeClick, onHoverCondition, allNodes = {} } = data as unknown as TriggerNodeData;
    const triggerNode = node.node as any;
    
    // Parse condition tree recursively
    const parseConditionTree = (condition: any): ParsedCondition[] => {
        if (!condition) return [];
        
        const result: ParsedCondition[] = [];
        
        const parseCondition = (cond: any, connector: 'and' | 'or' | null = null) => {
            if (!cond) return;
            
            // Get node name
            let nodeName = "Unknown";
            if (cond.uuid === "client") {
                nodeName = "Client";
            } else if (cond.uuid === "multyx") {
                nodeName = "Multyx";
            } else if (allNodes[cond.uuid]) {
                nodeName = allNodes[cond.uuid]?.nodeName ?? cond.uuid;
            }
            
            // Get event name
            const event = cond.state || "Unknown";
            
            result.push({ nodeName, event, connector });
            
            // Parse AND conditions
            if (cond.and) {
                parseCondition(cond.and, 'and');
            }
            
            // Parse OR conditions
            if (cond.or) {
                parseCondition(cond.or, 'or');
            }
        };
        
        parseCondition(condition);
        return result;
    };
    
    const conditions = parseConditionTree(triggerNode.condition);
    
    return (
        <div
            className={`min-w-[200px]`}
            onClick={() => onNodeClick?.(node.nodeId)}
            style={{ minHeight: '60px' }}
        >
            <Handle type="target" position={Position.Left} className="w-3 h-3 bg-white" />
            
            <div className="flex flex-col h-full gap-1 bg-slate-500/10 rounded-lg">
                {/* Main node header */}
                <div className={`flex flex-row items-center justify-between p-2 cursor-pointer rounded-t-lg transition-all hover:shadow-xl ${TypeToBgColor("Trigger")} ${TypeToBorderColor("Trigger")}`}>
                    <Clapperboard className={`w-4 h-4 text-fuchsia-200`} />
                    <div className={`text-xs text-fuchsia-200 font-header font-semibold`}>Trigger</div>
                </div>
                
                {/* Conditions display */}
                <div className="relative flex flex-col gap-1 font-header rounded-b-lg">
                    {conditions.length === 0 ? (
                        <div className={`text-${TypeToTextColor("Trigger")} text-xs`}>No conditions</div>
                    ) : (
                        conditions.map((condition, index) => (
                            <div
                                key={index}
                                className={`px-2 py-1 text-xs cursor-pointer flex-1 bg-slate-700/50 ${index === conditions.length - 1 ? "rounded-b-lg" : ""}`}
                            >
                                <div className={`truncate text-slate-400 font-medium`}>
                                    {condition.nodeName} &gt; {condition.event}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
            
            <Handle type="source" position={Position.Right} className="w-3 h-3 bg-white" />
        </div>
    );
}

export default memo(TriggerNode);
