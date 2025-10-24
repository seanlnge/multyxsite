"use client";

import { memo, useState } from "react";
import { Handle, Position } from '@xyflow/react';
import { Timer, Plus } from "lucide-react";
import type { NodeProps } from '@xyflow/react';
import type { WorkspaceNode } from "../../../reducer/types";
import { TypeToBgColor, TypeToBorderColor, TypeToTextColor } from "../../../utils";
import { CreateMenu } from "./createmenu";
import { WorkspaceRace } from "~/lib/types";

interface RaceNodeData {
    node: WorkspaceNode<"race">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    edges?: any[];
    onConnect?: (params: any) => void;
    openCreateMenu?: (x: number, y: number, sourceNodeId: string) => void;
}

function RaceNode({ data }: NodeProps) {
    const { node, onNodeClick, onHoverCondition, edges = [], onConnect, openCreateMenu } = data as unknown as RaceNodeData;
    const raceNode = node.node as WorkspaceRace;
    const functions = raceNode.functions || [];
    const [showCreateMenu, setShowCreateMenu] = useState(false);
    const [createMenuPosition, setCreateMenuPosition] = useState({ x: 0, y: 0 });
    
    // Check if main node handle is orphaned (no functions with actionUuid)
    const hasConnectedFunctions = functions.some((func: any) => func.actionUuid);
    const isMainNodeOrphaned = functions.length === 0 || !hasConnectedFunctions;
    
    // Check if this node has incoming connections
    const hasIncomingConnections = edges.some((edge: any) => edge.target === node.nodeId);
    
    return (
        <div className="relative">
            {/* Main Race Node */}
            <div
                className={`w-[200px] h-[40px]`}
                onClick={() => onNodeClick?.(node.nodeId)}
            >
                <Handle type="target" position={Position.Top} className="w-3 h-3 bg-white" />
                
                <div className="flex flex-row h-full bg-slate-500/10 rounded-lg">
                    {/* Part 1: Icon (left, colored) */}
                    <div className={`w-20 min-w-[80px] flex items-center justify-center cursor-pointer rounded-l-lg transition-all hover:shadow-xl ${TypeToBgColor("Race")} ${TypeToBorderColor("Race")}`}>
                        <Timer className={`w-4 h-4 text-orange-200`} />
                    </div>
                    
                    {/* Part 3: Context block (milliseconds) */}
                    <div className="flex items-center px-2 bg-slate-500/10 rounded-r-lg flex-1">
                        <div className="text-xs text-slate-400 font-medium truncate">
                            {raceNode.context?.name || "Result"}
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Case Nodes - positioned one layer below */}
            {functions.map((func: any, index: number) => {
                const functionName = func.functionUuid || `Function ${index + 1}`;
                const caseY = 80; // One layer below (40px height + 40px gap)
                const caseX = (index - functions.length / 2) * 200; // Spread horizontally
                const isCaseOrphaned = !func.actionUuid;
                
                return (
                    <div
                        key={`race-case-${index}`}
                        className="absolute"
                        style={{ 
                            top: `${caseY}px`, 
                            left: `${caseX}px`,
                            width: '160px',
                            height: '40px'
                        }}
                    >
                        <Handle type="target" position={Position.Top} className="w-3 h-3 bg-white" />
                        
                        <div className="flex flex-row h-full bg-slate-500/10 rounded-lg border-2 border-orange-500/50">
                            <div className="w-20 min-w-[80px] flex items-center justify-center bg-orange-500/20 rounded-l-lg">
                                <Timer className="w-4 h-4 text-orange-200" />
                            </div>
                            <div className="flex items-center px-2 bg-slate-700/50 rounded-r-lg flex-1">
                                <div className="text-xs text-slate-400 font-medium truncate">
                                    {functionName}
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
            
            {/* Default source handle if no functions or orphaned */}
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

export default memo(RaceNode);
