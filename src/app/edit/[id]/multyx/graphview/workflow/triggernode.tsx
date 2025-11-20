"use client";

import { memo, useMemo, useState, useCallback } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor, capitalize } from "../../utils";
import { useEditor } from '../../reducer/provider';
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

interface TriggerNodeData {
    node: WorkspaceNode<"trigger">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    openCreateMenu?: (sourceNodeId: string) => void;
}

interface ParsedCondition {
    nodeName: string;
    nodeType: string;
    event: string;
    connector: 'and' | 'or' | null;
}

interface ConditionNode {
    uuid: string;
    state?: string;
    and?: ConditionNode;
    or?: ConditionNode;
}

function TriggerNode({ data }: { data: TriggerNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const { state } = useEditor();
    const triggerNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    
    // Check if handle is orphaned (no "then" connection)
    const isOrphaned = !triggerNode.then;
    
    // Parse condition tree recursively
    const parseConditionTree = useCallback((condition: ConditionNode | null | undefined): ParsedCondition[] => {
        if (!condition) return [];
        
        const result: ParsedCondition[] = [];
        
        const parseCondition = (cond: ConditionNode | null | undefined, connector: 'and' | 'or' | null = null) => {
            if (!cond) return;
            
            // Get node name
            let nodeName = "Unknown";
            let nodeType = "Unknown";
            
            // Handle special "multyx" case
            if (cond.uuid === "multyx") {
                nodeName = "Multyx";
                nodeType = "multyx";
            } else {
                const node = state.nodes[cond.uuid];
                if(node) {
                    nodeName = node.nodeName;
                    nodeType = node.nodeType;
                }
            }
            
            // Get event name
            const event = cond.state ?? "Unknown";
            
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
    }, [state.nodes]);
    
    const conditions = useMemo(() => parseConditionTree(triggerNode.condition as ConditionNode | null | undefined), [triggerNode.condition, parseConditionTree]);

    const firstCondition = conditions[0] ?? { nodeName: "Unknown", nodeType: "Unknown", event: "Unknown", connector: null };

    return (
        <Tooltip>
            <TooltipTrigger id="trigger-node-tooltip" asChild>
        <div
            id="trigger-node-block"
            className={`w-[200px] h-[40px]`}
            onClick={() => onNodeClick?.(node.nodeId)}
            onMouseEnter={() => setIsNodeHovered(true)}
            onMouseLeave={() => setIsNodeHovered(false)}
        >
            <div id="trigger-node-button" className={`flex flex-row h-full w-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Trigger")}`}>
                {/* Part 1: Node name (left, colored) */}
                <div className={`min-w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Trigger")} ${TypeToBorderColor("Trigger")}`}>
                    {(() => {
                        const Icon = NODE_INFO.trigger.icon;
                        return <Icon className={`w-5 h-5 ${NODE_INFO.trigger.iconColor ?? ""}`} />;
                    })()}
                </div>
                
                {/* Part 2: First condition (10% opacity) */}
                {conditions.length > 0 && (
                    <div className="flex items-center px-2 bg-fuchsia-500/10 flex-1 gap-2 overflow-hidden">
                        <div className="flex items-center gap-1">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-sm border ${
                                firstCondition.nodeType === "multyx" 
                                    ? "border-purple-500 bg-purple-500/50" 
                                    : `${TypeToBorderColor(capitalize(firstCondition.nodeType))} ${TypeToBgColor(capitalize(firstCondition.nodeType))}`
                            } text-black/80 dark:text-white/90 truncate`}>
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
            </div>
            
            {/* Context handle (hidden, non-interactive) */}
            <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
            
            <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white" />
            
            {isOrphaned && (
                <div 
                    id="trigger-then-plus-button"
                    className={`absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 transition-opacity ${isNodeHovered || isPlusButtonHovered ? 'opacity-100' : 'opacity-0'}`}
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
                <p>{NODE_INFO.trigger.shortDescription}</p>
            </TooltipContent>
        </Tooltip>
    );
}

export default memo(TriggerNode);
