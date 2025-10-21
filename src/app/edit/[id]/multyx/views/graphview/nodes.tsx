"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps, type Node as ReactFlowNode } from '@xyflow/react';
import type { WorkspaceNode } from "../../reducer/types";
import { TypeToBgColor, TypeToBorderColor, TypeToTextColor } from "../../utils";
import { getWorkflowLayout } from "./layout";
import RaceNode from "./racenode";
import SwitchNode from "./switchnode";
import TriggerNode from "./triggernode";
import CallNode from "./callnode";

interface CustomNodeData {
    label: string;
    nodeType: string;
    onNodeClick?: (nodeId: string) => void;
    onSwitchToGroup?: (groupId: string) => void;
    node?: WorkspaceNode;
}

interface WorkflowNodeData {
    node: WorkspaceNode;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
}

// Helper function to get circular position
function getCircularPosition(index: number, total: number, radius: number): { x: number; y: number } {
    if (total === 0) return { x: 0, y: 0 };
    
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2; // Start from top
    return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius
    };
}

function CustomNode({ data }: NodeProps) {
    const { label, nodeType, onNodeClick } = data as unknown as CustomNodeData;
    
    // Determine if this is a workflow node (should not show label)
    const isWorkflowNode = ['race', 'switch', 'trigger', 'call'].includes(nodeType);
    
    return (
        <div
            className={`min-w-[120px] p-3 rounded-lg border-2 shadow-lg cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor(nodeType)} ${TypeToBorderColor(nodeType)}`}
            onClick={() => onNodeClick?.((data as unknown as CustomNodeData).node?.nodeId || '')}
        >
            <Handle type="target" position={Position.Top} className="w-3 h-3 bg-gray-400" />
            
            <div className="flex flex-col items-center gap-1">
                <div className={`text-sm font-semibold ${TypeToTextColor(nodeType)}`}>
                    {nodeType.charAt(0).toUpperCase() + nodeType.slice(1)}
                </div>
                
                {/* Only show label for basis nodes */}
                {!isWorkflowNode && label && (
                    <div className="text-xs text-gray-600 dark:text-gray-400 text-center truncate max-w-[100px]">
                        {label}
                    </div>
                )}
            </div>
            
            <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-gray-400" />
        </div>
    );
}

// Define nodeTypes outside of component to prevent recreation on every render
export const nodeTypes = {
    custom: CustomNode,
    raceNode: RaceNode,
    switchNode: SwitchNode,
    triggerNode: TriggerNode,
    callNode: CallNode,
};

export function extractNodesFromWorkflow(
    nodes: WorkspaceNode[], 
    onNodeClick?: (nodeId: string) => void, 
    activeTab?: string, 
    onSwitchToGroup?: (groupId: string) => void
): ReactFlowNode[] {
    // Filter nodes based on active tab
    let filteredNodes = nodes;
    
    if (activeTab === 'basis') {
        // Show only basis nodes (client, team, state, signal, display, function)
        filteredNodes = nodes.filter(node => 
            ['client', 'team', 'state', 'signal', 'display', 'function'].includes(node.nodeType)
        );
        
        // Use circular layout for basis nodes
        const sortedNodes = filteredNodes.sort((a, b) => a.nodeId.localeCompare(b.nodeId));
        const radius = Math.max(200, 150 + sortedNodes.length * 15);
        
        return sortedNodes.map((node, index) => {
            const position = getCircularPosition(index, sortedNodes.length, radius);
            
            return {
                id: node.nodeId,
                type: 'custom',
                position,
                data: { 
                    label: node.nodeName, 
                    nodeType: node.nodeType, 
                    onNodeClick,
                    onSwitchToGroup,
                    node: node,
                },
            };
        });
        
    } else if (activeTab === 'workflow') {
        // Show only workflow nodes (race, switch, trigger, call)
        filteredNodes = nodes.filter(node => 
            ['race', 'switch', 'trigger', 'call'].includes(node.nodeType)
        );
        
        // Use dagre layout for workflow nodes
        const nodeData: Record<string, WorkflowNodeData> = {};
        filteredNodes.forEach(node => {
            nodeData[node.nodeId] = {
                node,
                onNodeClick,
                allNodes: nodes.reduce((acc, n) => ({ ...acc, [n.nodeId]: n }), {}),
            };
        });
        
        return getWorkflowLayout(filteredNodes, nodeData);
    }
    
    // If activeTab is undefined or 'all', show all nodes with circular layout
    const sortedNodes = filteredNodes.sort((a, b) => a.nodeId.localeCompare(b.nodeId));
    const radius = Math.max(200, 150 + sortedNodes.length * 15);
    
    return sortedNodes.map((node, index) => {
        const position = getCircularPosition(index, sortedNodes.length, radius);
        
        return {
            id: node.nodeId,
            type: 'custom',
            position,
            data: { 
                label: node.nodeName, 
                nodeType: node.nodeType, 
                onNodeClick,
                onSwitchToGroup,
                node: node,
            },
        };
    });
};