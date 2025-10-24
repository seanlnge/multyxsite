"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';
import { GitBranch, Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";

interface SwitchNodeData {
    node: WorkspaceNode<"switch">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (x: number, y: number, sourceNodeId: string) => void;
}

function SwitchNode({ data }: NodeProps) {
    const { node, onNodeClick, openCreateMenu } = data as unknown as SwitchNodeData;
    const switchNode = node.node as any;
    const cases = switchNode.cases || [];
    
    // Check if main node handle is orphaned (no cases with actionUuid and no default)
    const hasConnectedCases = cases.some((caseItem: any) => caseItem.actionUuid);
    const hasDefault = switchNode.defaultAction;
    const isMainNodeOrphaned = (cases.length === 0 || !hasConnectedCases) && !hasDefault;
    
    return (
        <div className="relative">
            {/* Main Switch Node */}
            <div
                className={`w-[200px] h-[40px]`}
                onClick={() => onNodeClick?.(node.nodeId)}
            >
                <Handle type="target" position={Position.Top} className="w-3 h-3 bg-white" />
                
                <div className="flex flex-row h-full bg-slate-500/10 rounded-lg">
                    {/* Part 1: Icon (left, colored) */}
                    <div className={`w-20 min-w-[80px] flex items-center justify-center cursor-pointer rounded-l-lg transition-all hover:shadow-xl ${TypeToBgColor("Switch")} ${TypeToBorderColor("Switch")}`}>
                        <GitBranch className={`w-4 h-4 text-indigo-200`} />
                    </div>
                    
                    {/* Part 2: Source data name (10% opacity) */}
                    <div className="flex items-center px-2 bg-indigo-500/10 rounded-r-lg flex-1">
                        <div className="text-xs text-slate-400 font-medium truncate">
                            {switchNode.source || "Data"}
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Case Nodes - positioned one layer below */}
            {cases.map((caseItem: any, index: number) => {
                const caseY = 80; // One layer below (40px height + 40px gap)
                const caseX = (index - cases.length / 2) * 200; // Spread horizontally
                const isCaseOrphaned = !caseItem.actionUuid;
                
                return (
                    <div
                        key={`switch-case-${index}`}
                        className="absolute"
                        style={{ 
                            top: `${caseY}px`, 
                            left: `${caseX}px`,
                            width: '160px',
                            height: '40px'
                        }}
                    >
                        <Handle type="target" position={Position.Top} className="w-3 h-3 bg-white" />
                        
                        <div className="flex flex-row h-full bg-slate-500/10 rounded-lg border-2 border-indigo-500/50">
                            <div className="w-20 min-w-[80px] flex items-center justify-center bg-indigo-500/20 rounded-l-lg">
                                <GitBranch className="w-4 h-4 text-indigo-200" />
                            </div>
                            <div className="flex items-center px-2 bg-slate-700/50 rounded-r-lg flex-1">
                                <div className="text-xs text-slate-400 font-medium truncate">
                                    {caseItem.value}
                                </div>
                            </div>
                        </div>
                        
                        {isCaseOrphaned ? (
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
                );
            })}
            
            {/* Default case node if has default action */}
            {switchNode.defaultAction && (
                <div
                    className="absolute"
                    style={{ 
                        top: '80px', 
                        left: `${(cases.length - cases.length / 2) * 200}px`,
                        width: '160px',
                        height: '40px'
                    }}
                >
                    <Handle type="target" position={Position.Top} className="w-3 h-3 bg-white" />
                    
                    <div className="flex flex-row h-full bg-slate-500/10 rounded-lg border-2 border-indigo-500/50">
                        <div className="w-20 min-w-[80px] flex items-center justify-center bg-indigo-500/20 rounded-l-lg">
                            <GitBranch className="w-4 h-4 text-indigo-200" />
                        </div>
                        <div className="flex items-center px-2 bg-slate-700/50 rounded-r-lg flex-1">
                            <div className="text-xs text-slate-400 font-medium truncate">
                                Default
                            </div>
                        </div>
                    </div>
                    
                    <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-white" />
                </div>
            )}
            
            {/* Default source handle if no cases and no default or orphaned */}
            {isMainNodeOrphaned ? (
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
    );
}

export default memo(SwitchNode);
