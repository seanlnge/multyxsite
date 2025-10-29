"use client";

import { memo, useMemo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Clapperboard, Plus, Minus, Ampersand, Ampersands, Tally2 } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { BasisNode, WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor, TypeToTextColor } from "../../../utils";
import { useEditor } from '../../../reducer/provider';
import { capitalize } from '../../../utils';

interface TriggerNodeData {
    node: WorkspaceNode<"trigger">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    openCreateMenu?: (x: number, y: number, sourceNodeId: string) => void;
}

interface ParsedCondition {
    nodeName: string;
    nodeType: string;
    event: string;
    connector: 'and' | 'or' | null;
}

function TriggerNode({ data }: { data: TriggerNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const { state } = useEditor();
    const triggerNode = node.node;
    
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
            let nodeType = "Unknown";
            const node = state.nodes[cond.uuid];
            if(node) {
                nodeName = node.nodeName;
                nodeType = node.nodeType;
            }
            
            // Get event name
            const event = cond.state || "Unknown";
            
            result.push({ nodeName, nodeType, event, connector });
            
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
    
    const conditions = useMemo(() => parseConditionTree(triggerNode.condition), [triggerNode.condition]);

    const firstCondition = conditions[0] ?? { nodeName: "Unknown", nodeType: "Unknown", event: "Unknown", connector: null };
    
    return (
        <div
            className={`w-[200px] h-[40px]`}
            onClick={() => onNodeClick?.(node.nodeId)}
        >
            <div className={`flex flex-row h-full w-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Trigger")}`}>
                {/* Part 1: Node name (left, colored) */}
                <div className={`min-w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Trigger")} ${TypeToBorderColor("Trigger")}`}>
                    <Clapperboard className="w-5 h-5 text-fuchsia-200" />
                </div>
                
                {/* Part 2: First condition (10% opacity) */}
                {conditions.length > 0 && (
                    <div className="flex items-center px-2 bg-fuchsia-500/10 flex-1 gap-2 overflow-hidden">
                        <div className="flex items-center gap-1">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-sm border ${TypeToBorderColor(capitalize(firstCondition.nodeType))} ${TypeToBgColor(capitalize(firstCondition.nodeType))} text-black/80 dark:text-white/90 truncate`}>
                                {firstCondition.nodeName} → {firstCondition.event}
                            </span>
                            {conditions.length > 1 && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-sm border border-slate-300 bg-slate-200/50 dark:bg-slate-700/50 dark:border-slate-600 text-slate-700 dark:text-slate-200">
                                    +{conditions.length - 1}
                                </span>
                            )}
                        </div>
                    </div>
                )}
                
                {/* Part 3: Context block (if any condition involves Client) */}
                {conditions.find(c => c.nodeName.toLowerCase().includes("client")) && (
                    <div className="flex items-center px-2 bg-slate-500/10 flex-1">
                        <div className="text-xs text-slate-400 font-medium truncate">Client</div>
                    </div>
                )}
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

export default memo(TriggerNode);
