"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { Clapperboard, Plus, Minus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";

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
                nodeName = allNodes[cond.uuid].nodeName || cond.uuid;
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
            className="min-w-[200px] p-3 rounded-t-lg shadow-lg cursor-pointer transition-all hover:shadow-xl bg-purple-600 border-2 border-purple-700"
            onClick={() => onNodeClick?.(node.nodeId)}
            style={{ minHeight: '60px' }}
        >
            <Handle type="target" position={Position.Left} className="w-3 h-3 bg-white" />
            
            <div className="flex flex-col h-full">
                {/* Main node header */}
                <div className="flex items-center gap-2 mb-2">
                    <Clapperboard className="w-5 h-5 text-white" />
                    <span className="text-white font-semibold">Trigger</span>
                </div>
                
                {/* Conditions display */}
                <div className="flex flex-col gap-1">
                    {conditions.length === 0 ? (
                        <div className="text-purple-100 text-xs">No conditions</div>
                    ) : (
                        conditions.map((condition, index) => (
                            <div key={index} className="flex items-center gap-1">
                                {/* Connector icon */}
                                {condition.connector && (
                                    <div className="flex items-center">
                                        {condition.connector === 'and' ? (
                                            <Plus className="w-3 h-3 text-white" />
                                        ) : (
                                            <Minus className="w-3 h-3 text-white" />
                                        )}
                                    </div>
                                )}
                                
                                {/* Condition box */}
                                <div
                                    className="bg-purple-500/50 rounded px-2 py-1 text-xs text-white cursor-pointer hover:bg-purple-500/70 transition-colors flex-1"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onNodeClick?.(node.nodeId);
                                    }}
                                    onMouseEnter={() => {
                                        // Find the connected node and highlight it
                                        const connectedNodeId = condition.nodeName === "Client" ? "client" : 
                                                               condition.nodeName === "Multyx" ? "multyx" :
                                                               Object.keys(allNodes).find(id => allNodes[id].nodeName === condition.nodeName);
                                        if (connectedNodeId) {
                                            onHoverCondition?.(connectedNodeId);
                                        }
                                    }}
                                    onMouseLeave={() => onHoverCondition?.(null)}
                                >
                                    <div className="truncate">
                                        {condition.nodeName} → {condition.event}
                                    </div>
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
