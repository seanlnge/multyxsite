import type { WorkspaceNode } from "../../reducer/types";
import { Handle, Position } from "@xyflow/react";
import type { Node, NodeTypes } from "@xyflow/react";
import { getCircularPosition } from "./positions";
import { MultyxTypeToColor } from "../../utils";
import { useReactFlow } from "@xyflow/react";
import { useMemo } from "react";

function CustomNode({ data, id }: { data: { label: string; nodeType: string; onNodeClick?: (nodeId: string) => void; onSwitchToGroup?: (groupId: string) => void; groupData?: { title: string; description?: string; references: string[]; allNodes: WorkspaceNode[] } }, id: string }) {
    const { setCenter, getInternalNode } = useReactFlow();
    
    const handleNodeClick = () => {
        // If this is a group node, switch to group tab when clicked
        if (data.nodeType === 'group' && data.onSwitchToGroup) {
            data.onSwitchToGroup(`group-${id}`);
        } else {
            data.onNodeClick?.(id);
        }
    };
    
    const handleNodeDoubleClick = () => {
        // Center the node on the screen
        const internalNode = getInternalNode(id);
        if(internalNode) {
            const x = internalNode.position.x + (internalNode.measured?.width ?? 0) / 2;
            const y = internalNode.position.y + (internalNode.measured?.height ?? 0) / 2;
            void setCenter(x, y, { duration: 800, zoom: 1.5 });
        }
    };

    const sysType = data.nodeType.charAt(0).toUpperCase() + data.nodeType.slice(1);
    
    // Get the actual nodes that are in this group (for group nodes)
    const groupNodes = useMemo(() => {
        if (data.nodeType !== 'group' || !data.groupData) return [];
        return data.groupData.references
            .map(refId => data.groupData!.allNodes.find(n => n.nodeId === refId))
            .filter(Boolean) as WorkspaceNode[];
    }, [data.nodeType, data.groupData]);
    
    // Use slate-500 styling for group nodes, otherwise use the normal color scheme
    const isGroup = data.nodeType === 'group';
    const bgColor = isGroup ? 'bg-slate-500/50 border-slate-600' : MultyxTypeToColor(sysType, ["bg", "border"]);
    const textColor = isGroup ? 'text-slate-200' : MultyxTypeToColor(sysType, ["text"]);
    const displayLabel = isGroup ? (data.groupData?.title || data.label) : data.label;
    const displayType = isGroup ? 'Group' : sysType;
    
    return (
        <div 
            className={`px-4 py-2 font-header shadow-lg rounded-lg w-[120px] relative cursor-pointer hover:shadow-xl transition-shadow ${bgColor}`}
            onClick={handleNodeClick}
            onDoubleClick={handleNodeDoubleClick}
        >
            <div className={`text-sm font-medium truncate`}>
                {displayLabel}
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
            <div className={`ml-auto text-xs ${textColor}`}>
                {displayType}
            </div>
            {isGroup && (
                <div className="text-xs text-slate-300 mt-1">
                    {groupNodes.length} nodes
                </div>
            )}
        </div>
    );
};


// Define nodeTypes outside of component to prevent recreation on every render
export const nodeTypes: NodeTypes = {
    custom: CustomNode,
};

export function extractNodesFromWorkflow(nodes: WorkspaceNode[], onNodeClick?: (nodeId: string) => void, activeTab?: string, onSwitchToGroup?: (groupId: string) => void): Node[] {
    // If viewing a specific group tab, show only the nodes in that group
    if (activeTab && activeTab.startsWith('group-')) {
        const groupId = activeTab.replace('group-', '');
        const groupNode = nodes.find(n => n.nodeId === groupId);
        if (groupNode && groupNode.nodeType === 'group') {
            const group = groupNode.node as any;
            const containedNodes = group.references
                ?.map((refId: string) => nodes.find(n => n.nodeId === refId))
                .filter(Boolean) as WorkspaceNode[] || [];
            
            // Layout contained nodes in a circle
            const radius = Math.max(150, 100 + containedNodes.length * 10);
            const workflowNodes: Node[] = [];
            
            containedNodes.forEach((node, index) => {
                const position = getCircularPosition(index, containedNodes.length, radius);
                
                workflowNodes.push({
                    id: node.nodeId,
                    type: 'custom',
                    position,
                    data: { 
                        label: node.nodeName, 
                        nodeType: node.nodeType, 
                        onNodeClick,
                        onSwitchToGroup,
                        ...(node.nodeType === 'group' && {
                            groupData: {
                                title: (node.node as any).title || node.nodeName,
                                description: (node.node as any).description,
                                references: (node.node as any).references || [],
                                allNodes: nodes
                            }
                        })
                    },
                });
            });
            
            return workflowNodes;
        }
    }
    
    // Main view: show all nodes
    const nodesToLayout = nodes;
    
    // Sort nodes by nodeId for consistent positioning
    const sortedNodes = nodesToLayout.sort((a, b) => a.nodeId.localeCompare(b.nodeId));
    
    // Calculate radius based on number of nodes
    const radius = Math.max(200, 150 + sortedNodes.length * 15);
    
    const workflowNodes: Node[] = [];
    
    sortedNodes.forEach((node, index) => {
        const position = getCircularPosition(index, sortedNodes.length, radius);
        
        workflowNodes.push({
            id: node.nodeId,
            type: 'custom',
            position,
            data: { 
                label: node.nodeName, 
                nodeType: node.nodeType, 
                onNodeClick,
                onSwitchToGroup,
                ...(node.nodeType === 'group' && {
                    groupData: {
                        title: (node.node as any).title || node.nodeName,
                        description: (node.node as any).description,
                        references: (node.node as any).references || [],
                        allNodes: nodes
                    }
                })
            },
        });
    });

    return workflowNodes;
};