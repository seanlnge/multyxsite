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
    edges?: any[];
    onConnect?: (params: any) => void;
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
    const nodeTypeCapitalized = nodeType.charAt(0).toUpperCase() + nodeType.slice(1);
    
    return (
        <div 
            className={`px-4 py-2 font-header shadow-lg rounded-lg w-[120px] relative cursor-pointer hover:shadow-xl transition-shadow ${TypeToBgColor(nodeTypeCapitalized)} ${TypeToBorderColor(nodeTypeCapitalized)}`}
            onClick={() => onNodeClick?.((data as unknown as CustomNodeData).node?.nodeId || '')}
        >
            <div className={`text-sm font-medium truncate`}>
                {label}
            </div>
            <Handle
                type="source"
                position={Position.Bottom}
                id="source"
                style={{ opacity: 0 }}
            />
            <Handle
                type="target"
                position={Position.Top}
                id="target"
                style={{ opacity: 0 }}
            />
            <div className={`ml-auto text-xs ${TypeToTextColor(nodeTypeCapitalized)}`}>
                {nodeTypeCapitalized}
            </div>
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
    onSwitchToGroup?: (groupId: string) => void,
    edges?: any[],
    onConnect?: (params: any) => void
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
                edges: edges || [],
                onConnect,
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