"use client";

import { memo, useMemo, useState, useCallback } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { useEditor } from '../../reducer/provider';
import { NODE_INFO } from "../../nodes/nodeInfo";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import TriggerModal from "../../modals/workflow/trigger";
import { hasIncomingConnection } from "./workflowUtils";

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
    const allNodes = (data as any).allNodes ?? {};
    const incoming = hasIncomingConnection(node.nodeId, allNodes);
    
    const isOrphaned = !triggerNode.then;
    
    const parseConditionTree = useCallback((condition: ConditionNode | null | undefined): ParsedCondition[] => {
        if (!condition) return [];
        
        const result: ParsedCondition[] = [];
        
        const parseCondition = (cond: ConditionNode | null | undefined, connector: 'and' | 'or' | null = null) => {
            if (!cond) return;
            
            let nodeName = "Unknown";
            let nodeType = "Unknown";
            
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
            
            const event = cond.state ?? "Unknown";
            
            result.push({ nodeName, nodeType, event, connector });
            
            if (cond.and) {
                parseCondition(cond.and, 'and');
            }
            
            if (cond.or) {
                parseCondition(cond.or, 'or');
            }
        };
        
        parseCondition(condition);
        return result;
    }, [state.nodes]);
    
    const conditions = useMemo(() => parseConditionTree(triggerNode.condition as ConditionNode | null | undefined), [triggerNode.condition, parseConditionTree]);

    const firstCondition = conditions[0] ?? { nodeName: "Client", nodeType: "client", event: "mousedown", connector: null };
    const extraConditions = conditions.length > 1 ? conditions.length - 1 : 0;
    const rawEvent = (firstCondition.event ?? "").trim();
    const eventLabel = rawEvent.toLowerCase() === "truthy" ? "" : rawEvent;

    return (
        <Popover>
            <PopoverTrigger id="trigger-node-tooltip" asChild>
                <div
                    id="trigger-node-block"
                    className="relative inline-flex"
                    onClick={() => onNodeClick?.(node.nodeId)}
                    onMouseEnter={() => setIsNodeHovered(true)}
                    onMouseLeave={() => setIsPlusButtonHovered(false)}
                >
                    <div className={`inline-flex items-center gap-2 rounded-lg ${NODE_INFO.trigger.bgColor} text-white shadow-md px-4 py-2 font-semibold whitespace-nowrap`}>
                        <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white border border-white/60" style={{ left: 20, visibility: incoming ? "hidden" : "visible" }} />

                        <span className="text-[11px] tracking-wide">When</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{firstCondition.nodeName}</span>
                        {eventLabel && (
                            <>
                                <span className="text-[11px] tracking-wide">does</span>
                                <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{eventLabel}</span>
                            </>
                        )}
                        {extraConditions > 0 && (
                            <span className="text-xs font-medium text-white/80">(+{extraConditions} more)</span>
                        )}

                        <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
                        <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white border border-fuchsia-200" style={{ left: 20, visibility: triggerNode.then ? "hidden" : "visible" }} />
                    </div>
                    
                    {isOrphaned && (
                        <div 
                            id="trigger-then-plus-button"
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
                            <div className="w-6 h-6 rounded-full bg-white text-fuchsia-700 border border-fuchsia-200 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                                +
                            </div>
                        </div>
                    )}
                </div>
            </PopoverTrigger>
            <PopoverContent className="w-96 max-w-[95vw] p-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg">
                <TriggerModal node={node as WorkspaceNode<"trigger">} />
            </PopoverContent>
        </Popover>
    );
}

export default memo(TriggerNode);
