"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { Clapperboard, Plus, Minus, Ampersand, Ampersands, Tally2 } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor, TypeToTextColor } from "../../../utils";
import { ContextMenu } from "./contextmenu";

interface TriggerNodeData {
    node: WorkspaceNode<"trigger">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    openCreateMenu?: (x: number, y: number, sourceNodeId: string) => void;
}

interface ParsedCondition {
    nodeName: string;
    event: string;
    connector: 'and' | 'or' | null;
}

function TriggerNode({ data }: NodeProps) {
    const { node, onNodeClick, onHoverCondition, allNodes = {}, openCreateMenu } = data as unknown as TriggerNodeData;
    const triggerNode = node.node as any;
    
    // Check if handle is orphaned (no "then" connection)
    const isOrphaned = !triggerNode.then;
    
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
        <ContextMenu nodeId={node.nodeId}>
            <div
                className={`w-[200px] h-[40px]`}
                onClick={() => onNodeClick?.(node.nodeId)}
            >
                <div className="flex flex-row h-full bg-slate-500/10 rounded-lg">
                    {/* Part 1: Icon (left, colored) */}
                    <div className={`w-20 min-w-[80px] flex items-center justify-center cursor-pointer rounded-l-lg transition-all hover:shadow-xl ${TypeToBgColor("Trigger")} ${TypeToBorderColor("Trigger")}`}>
                        <Clapperboard className={`w-4 h-4 text-fuchsia-200`} />
                    </div>
                    
                    {/* Part 2: First condition (10% opacity) */}
                    {conditions.length > 0 && (
                        <div className="flex items-center px-2 bg-fuchsia-500/10 rounded-r-lg flex-1">
                            <div className="text-xs text-slate-400 font-medium truncate">
                                {conditions[0]?.nodeName} → {conditions[0]?.event}
                                {conditions.length > 1 && "..."}
                            </div>
                        </div>
                    )}
                    
                    {/* Part 3: Context block (if any condition involves Client) */}
                    {triggerNode.context && (
                        <div className="flex items-center px-2 bg-slate-500/10 rounded-r-lg flex-1">
                            <div className="text-xs text-slate-400 font-medium truncate">
                                {triggerNode.context.name}
                            </div>
                        </div>
                    )}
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

export default memo(TriggerNode);
