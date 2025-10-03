import type { WorkspaceNode } from "../../reducer/types";
import { Handle, Position } from "@xyflow/react";
import type { Node, NodeTypes } from "@xyflow/react";
import { getGridBasedRandomPosition, getCircularPosition, getGroupedPosition } from "./positions";
import { MultyxTypeToColor } from "../../utils";
import { useReactFlow } from "@xyflow/react";

function CustomNode({ data, id }: { data: { label: string; nodeType: string; onNodeClick?: (nodeId: string) => void }, id: string }) {
    const { setCenter, getInternalNode } = useReactFlow();
    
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
    
    return (
        <div 
            className={`px-4 py-2 font-header shadow-lg rounded-lg w-[120px] relative cursor-pointer hover:shadow-xl transition-shadow ${MultyxTypeToColor(sysType, ["bg", "border"])}`}
            onClick={() => data.onNodeClick?.(id)}
            onDoubleClick={handleNodeDoubleClick}
        >   
            <div className={`text-sm font-medium truncate`}>
                {data.label}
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
            <div className={`ml-auto text-xs ${MultyxTypeToColor(sysType, ["text"])}`}>
                {sysType}
            </div>
        </div>
    );
};

// Define nodeTypes outside of component to prevent recreation on every render
export const nodeTypes: NodeTypes = {
    custom: CustomNode,
};

export function extractNodesFromWorkflow(nodes: WorkspaceNode[], layoutMode: "hierarchical" | "circular" | "grouped" | "random", onNodeClick?: (nodeId: string) => void): Node[] {
    // Group nodes by type
    const nodeTypes = {
        trigger: nodes.filter(n => n.nodeType === 'trigger'),
        team: nodes.filter(n => n.nodeType === 'team'),
        state: nodes.filter(n => n.nodeType === 'state'),
        function: nodes.filter(n => n.nodeType === 'function'),
        display: nodes.filter(n => n.nodeType === 'display'),
        client: nodes.filter(n => n.nodeType === 'client'),
        signal: nodes.filter(n => n.nodeType === 'signal'),
    };
    
    const workflowNodes: Node[] = [];
    
    // Position nodes based on layout mode
    switch (layoutMode) {
        case "hierarchical": {
            let yOffset = -200;
            const horizontalSpacing = 250;
            const verticalSpacing = 200;
            
            // Position triggers at the top
            nodeTypes.trigger.forEach((node, index) => {
                const totalTriggers = nodeTypes.trigger.length;
                const startX = -(totalTriggers - 1) * horizontalSpacing / 2;
                
                workflowNodes.push({
                    id: node.nodeId,
                    type: 'custom',
                    position: { 
                        x: startX + index * horizontalSpacing, 
                        y: yOffset
                    },
                    data: { 
                        label: node.nodeName, 
                        nodeType: node.nodeType, 
                        onNodeClick 
                    },
                });
            });
            
            yOffset += verticalSpacing;
            
            // Position team nodes in the middle
            nodeTypes.team.forEach((node, index) => {
                const totalTeam = nodeTypes.team.length;
                const startX = -(totalTeam - 1) * horizontalSpacing / 2;
                
                workflowNodes.push({
                    id: node.nodeId,
                    type: 'custom',
                    position: { 
                        x: startX + index * horizontalSpacing, 
                        y: yOffset
                    },
                    data: { 
                        label: node.nodeName, 
                        nodeType: node.nodeType, 
                        onNodeClick 
                    },
                });
            });
            
            yOffset += verticalSpacing;
            
            // Position state nodes
            nodeTypes.state.forEach((node, index) => {
                const totalState = nodeTypes.state.length;
                const startX = -(totalState - 1) * horizontalSpacing / 2;
                
                workflowNodes.push({
                    id: node.nodeId,
                    type: 'custom',
                    position: { 
                        x: startX + index * horizontalSpacing, 
                        y: yOffset
                    },
                    data: { 
                        label: node.nodeName, 
                        nodeType: node.nodeType, 
                        onNodeClick 
                    },
                });
            });
            
            yOffset += verticalSpacing;
            
            // Position functions
            nodeTypes.function.forEach((node, index) => {
                const totalFunctions = nodeTypes.function.length;
                const startX = -(totalFunctions - 1) * horizontalSpacing / 2;
                
                workflowNodes.push({
                    id: node.nodeId,
                    type: 'custom',
                    position: { 
                        x: startX + index * horizontalSpacing, 
                        y: yOffset
                    },
                    data: { 
                        label: node.nodeName, 
                        nodeType: node.nodeType, 
                        onNodeClick 
                    },
                });
            });
            
            yOffset += verticalSpacing;
            
            // Position display nodes
            nodeTypes.display.forEach((node, index) => {
                const totalDisplays = nodeTypes.display.length;
                const startX = -(totalDisplays - 1) * horizontalSpacing / 2;
                
                workflowNodes.push({
                    id: node.nodeId,
                    type: 'custom',
                    position: { 
                        x: startX + index * horizontalSpacing, 
                        y: yOffset
                    },
                    data: { 
                        label: node.nodeName, 
                        nodeType: node.nodeType, 
                        onNodeClick 
                    },
                });
            });
            
            yOffset += verticalSpacing;
            
            // Position signal nodes
            nodeTypes.signal.forEach((node, index) => {
                const totalSignals = nodeTypes.signal.length;
                const startX = -(totalSignals - 1) * horizontalSpacing / 2;
                
                workflowNodes.push({
                    id: node.nodeId,
                    type: 'custom',
                    position: { 
                        x: startX + index * horizontalSpacing, 
                        y: yOffset
                    },
                    data: { 
                        label: node.nodeName, 
                        nodeType: node.nodeType, 
                        onNodeClick 
                    },
                });
            });
            
            yOffset += verticalSpacing;
            
            // Position client nodes like regular nodes
            nodeTypes.client.forEach((node, index) => {
                const totalClients = nodeTypes.client.length;
                const startX = -(totalClients - 1) * horizontalSpacing / 2;
                
                workflowNodes.push({
                    id: node.nodeId,
                    type: 'custom',
                    position: { 
                        x: startX + index * horizontalSpacing, 
                        y: yOffset
                    },
                    data: { 
                        label: node.nodeName, 
                        nodeType: node.nodeType, 
                        onNodeClick 
                    },
                });
            });
            
            break;
        }
        
        case "circular": {
            const radius = 200 + nodes.length * 10;
            
            // Sort nodes by nodeId (UUID) for consistent positioning
            const sortedNodes = nodes.sort((a, b) => a.nodeId.localeCompare(b.nodeId));
            
            sortedNodes.forEach((node, index) => {
                const position = getCircularPosition(index, sortedNodes.length, radius);
                
                workflowNodes.push({
                    id: node.nodeId,
                    type: 'custom',
                    position,
                    data: { 
                        label: node.nodeName, 
                        nodeType: node.nodeType, 
                        onNodeClick 
                    },
                });
            });
            break;
        }
        
        case "grouped": {
            const allNodesByType = {
                trigger: nodeTypes.trigger,
                team: nodeTypes.team,
                state: nodeTypes.state,
                function: nodeTypes.function,
                display: nodeTypes.display,
                client: nodeTypes.client,
                signal: nodeTypes.signal,
            };
            
            nodes.forEach((node, index) => {
                const position = getGroupedPosition(node, index, allNodesByType);
            
                workflowNodes.push({
                    id: node.nodeId,
                    type: 'custom',
                    position,
                    data: { 
                        label: node.nodeName, 
                        nodeType: node.nodeType, 
                        onNodeClick 
                    },
                });
            });
            break;
        }
        
        case "random": {const usedPositions = new Set<string>();
            // Sort nodes by nodeId (UUID) for consistent positioning
            const sortedNodes = nodes.sort((a, b) => a.nodeId.localeCompare(b.nodeId));
            
            sortedNodes.forEach((node, index) => {
                const position = getGridBasedRandomPosition(index, usedPositions, sortedNodes.length);
                
                workflowNodes.push({
                    id: node.nodeId,
                    type: 'custom',
                    position,
                    data: { 
                        label: node.nodeName, 
                        nodeType: node.nodeType, 
                        onNodeClick 
                    },
                });
            });
            break;
        }
    }

    return workflowNodes;
};