"use client";

import type { EditorState, EditorStateAPI } from "../reducer/types";
import { useMemo, useEffect } from "react";
import { 
    ReactFlow,
    Node,
    Edge,
    Background, 
    Controls,
    NodeTypes,
    useReactFlow,
    ReactFlowProvider,
    BackgroundVariant,
    useUpdateNodeInternals,
    Handle,
    Position
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { WorkspaceNode } from "~/server/db/schema";

// Custom node component
const CustomNode = ({ data, id }: { data: { label: string; nodeType: string; onNodeClick?: (nodeId: string) => void }, id: string }) => {
    const isSystemNode = data.nodeType === 'system';
    
    const handleNodeClick = () => {
        // Only open nodes that are not system nodes (multyx and client)
        if (!isSystemNode && data.onNodeClick) {
            data.onNodeClick(id);
        }
    };
    
    return (
        <div 
            className={`px-4 py-2 shadow-lg rounded-lg min-w-[120px] relative cursor-pointer hover:shadow-xl transition-shadow ${
                isSystemNode 
                    ? 'bg-blue-50 border-2 border-blue-300' 
                    : 'bg-white border-2 border-gray-200'
            }`}
            onClick={handleNodeClick}
        >
            {/* Source handle (for outgoing connections) */}
            <Handle
                type="source"
                position={Position.Right}
                id="source"
                style={{ background: '#3b82f6' }}
            />
            
            {/* Target handle (for incoming connections) */}
            <Handle
                type="target"
                position={Position.Left}
                id="target"
                style={{ background: '#3b82f6' }}
            />
            
            <div className={`text-sm font-medium ${
                isSystemNode ? 'text-blue-900' : 'text-gray-900'
            }`}>
                {data.label}
            </div>
            <div className={`text-xs mt-1 ${
                isSystemNode ? 'text-blue-600' : 'text-gray-500'
            }`}>
                {data.nodeType}
            </div>
        </div>
    );
};

// Define nodeTypes outside of component to prevent recreation on every render
const nodeTypes: NodeTypes = {
    custom: CustomNode,
};

// Function to extract all edges from trigger conditions
const extractEdgesFromTriggers = (state: EditorState): Edge[] => {
    const edges: Edge[] = [];
    
    // Iterate through all nodes to find triggers
    Object.values(state.nodes).forEach((node) => {
        if (node.nodeType === "trigger") {
            const triggerNodeId = node.nodeId;
            
            // Recursive function to extract all referenced nodes from a condition
            const extractReferencedNodes = (condition: { uuid: string; state: string; positive: boolean; and: any; or: any }): string[] => {
                const referencedNodes: string[] = [];
                
                // Add the current condition's referenced node (including client and multyx)
                if (condition.uuid) {
                    referencedNodes.push(condition.uuid);
                }
                
                // Recursively check AND conditions
                if (condition.and) {
                    referencedNodes.push(...extractReferencedNodes(condition.and));
                }
                
                // Recursively check OR conditions
                if (condition.or) {
                    referencedNodes.push(...extractReferencedNodes(condition.or));
                }
                
                return referencedNodes;
            };
            
            // Extract all referenced nodes from this trigger's condition
            const triggerNode = node as WorkspaceNode<"trigger">;
            const referencedNodeIds = extractReferencedNodes(triggerNode.node.condition);
            
            // Create edges from trigger to each referenced node
            const randomColor = '#' + Math.floor(Math.random()*16777215).toString(16);
            referencedNodeIds.forEach((referencedNodeId, index) => {
                edges.push({
                    id: `${triggerNodeId}-${referencedNodeId}`,
                    source: triggerNodeId,
                    sourceHandle: 'source',
                    target: referencedNodeId,
                    targetHandle: 'target',
                    type: 'straight',
                    animated: false,
                    style: { stroke: randomColor, strokeWidth: 2 },
                    label: `Condition ${index + 1}`,
                    labelStyle: { fill: randomColor, fontWeight: 600 },
                    labelBgStyle: { fill: '#ffffff', fillOpacity: 0.8 },
                    labelBgPadding: [4, 4],
                    labelBgBorderRadius: 4,
                });
            });
        }
    });
    
    return edges;
};

const extractNodesFromWorkflow = (state: EditorState, onNodeClick?: (nodeId: string) => void): Node[] => {
    const nodes = Object.values(state.nodes);
    
    // Group nodes by type
    const nodeTypes = {
        trigger: nodes.filter(n => n.nodeType === 'trigger'),
        interactive: nodes.filter(n => n.nodeType === 'interactive'),
        function: nodes.filter(n => n.nodeType === 'function'),
    };
    
    const workflowNodes: Node[] = [];
    let yOffset = -200; // Start above (0,0)
    const horizontalSpacing = 250;
    const verticalSpacing = 200;
    
    // Position triggers at the top
    nodeTypes.trigger.forEach((node, index) => {
        const totalTriggers = nodeTypes.trigger.length;
        const startX = -(totalTriggers - 1) * horizontalSpacing / 2; // Center horizontally
        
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
    
    // Position interactive nodes in the middle
    nodeTypes.interactive.forEach((node, index) => {
        const totalInteractive = nodeTypes.interactive.length;
        const startX = -(totalInteractive - 1) * horizontalSpacing / 2; // Center horizontally
        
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
    
    // Position functions at the bottom
    nodeTypes.function.forEach((node, index) => {
        const totalFunctions = nodeTypes.function.length;
        const startX = -(totalFunctions - 1) * horizontalSpacing / 2; // Center horizontally
        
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

    // Add system nodes (client on far left, multyx on far right)
    const systemNodes: Node[] = [
        {
            id: 'client',
            type: 'custom',
            position: {
                x: -400, // Far left of centered workflow nodes
                y: 0, // Center vertically with workflow nodes
            },
            data: {
                label: 'Client',
                nodeType: 'system',
            },
        },
        {
            id: 'multyx',
            type: 'custom',
            position: {
                x: 400, // Far right of centered workflow nodes
                y: 0, // Center vertically with workflow nodes
            },
            data: {
                label: 'Multyx',
                nodeType: 'system',
            },
        },
    ];

    return [...workflowNodes, ...systemNodes];
};

function GraphViewContent({ state, editor }: { state: EditorState, editor: EditorStateAPI }) {
    const { setViewport } = useReactFlow();

    // Convert editor state nodes to ReactFlow nodes
    const nodes: Node[] = useMemo(() => {
        return extractNodesFromWorkflow(state, editor.openNode);
    }, [state.nodes, editor.openNode]);

    // Extract edges from trigger conditions
    const edges: Edge[] = useMemo(() => {
        return extractEdgesFromTriggers(state);
    }, [state.nodes]);

    // Set camera position when component mounts or camera changes
    useEffect(() => {
        setViewport({
            x: state.cameraX,
            y: state.cameraY,
            zoom: state.cameraZoom || 1,
        });
    }, [state.cameraX, state.cameraY, state.cameraZoom, setViewport]);

    return (
        <div className="w-full h-full">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                fitView
                className="bg-gray-50"
            >
                <Background 
                    variant={BackgroundVariant.Dots} 
                    gap={20} 
                    size={1}
                    color="#e5e7eb"
                />
                <Controls />
            </ReactFlow>
        </div>
    );
}

export default function GraphView({ state, editor }: { state: EditorState, editor: EditorStateAPI }) {
    return (
        <div className="w-full h-full">
            <ReactFlowProvider>
                <GraphViewContent state={state} editor={editor} />
            </ReactFlowProvider>
        </div>
    );
}