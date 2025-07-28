"use client";

import type { EditorState, EditorStateAPI } from "../../reducer/types";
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
    MarkerType,
    EdgeTypes,
    Handle,
    Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { WorkspaceNode } from "~/server/db/schema";
import FloatingEdge from "./floatingedge";
import FloatingConnectionLine from "./floatingconnection";
import { TypeToColor } from "../../utils";

// Custom node component
const CustomNode = ({ data, id }: { data: { label: string; nodeType: string; onNodeClick?: (nodeId: string) => void }, id: string }) => {
    const isSystemNode = data.nodeType === 'system';
    const { setCenter, getInternalNode } = useReactFlow();
    
    const handleNodeClick = () => {
        // Center the node on the screen
        const internalNode = getInternalNode(id);
        if(internalNode) {
            const x = internalNode.position.x + (internalNode.measured?.width ?? 0) / 2;
            const y = internalNode.position.y + (internalNode.measured?.height ?? 0) / 2;
            setCenter(x, y, { duration: 800, zoom: 1.5 });
        }
        if(data.onNodeClick) data.onNodeClick(id);
    };

    const sysType = data.nodeType.charAt(0).toUpperCase() + data.nodeType.slice(1);
    
    return (
        <div 
            className={`px-4 py-2 font-header shadow-lg rounded-lg min-w-[120px] relative cursor-pointer hover:shadow-xl transition-shadow ${TypeToColor(sysType, ["bg", "border"])}`}
            onClick={handleNodeClick}
        >   
            <div className={`text-sm font-medium`}>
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
            <div className={`ml-auto text-xs ${TypeToColor(sysType, ["text"])}`}>
                {sysType}
            </div>
        </div>
    );
};

// Define nodeTypes outside of component to prevent recreation on every render
const nodeTypes: NodeTypes = {
    custom: CustomNode,
};

// Function to extract all edges from trigger conditions and code references
const extractEdgesFromWorkflow = (state: EditorState): Edge[] => {
    const edges: Edge[] = [];
    const edgeIds: Set<string> = new Set();
    
    // Iterate through all nodes to find triggers and functions
    Object.values(state.nodes).forEach((node) => {
        const nodeId = node.nodeId;
        
        if (node.nodeType === "trigger") {
            const triggerNode = node as WorkspaceNode<"trigger">;
            
            // Extract edges from trigger conditions (solid lines)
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
            
            // Create edges from trigger to each referenced node in condition (solid lines)
            const referencedNodeIds = extractReferencedNodes(triggerNode.node.condition);
            referencedNodeIds.forEach((referencedNodeId) => {
                const edgeId = `${nodeId}-condition-${referencedNodeId}`;
                if(edgeIds.has(edgeId)) return;
                edgeIds.add(edgeId);
                
                edges.push({
                    id: edgeId,
                    source: nodeId,
                    sourceHandle: 'source',
                    target: referencedNodeId,
                    targetHandle: 'target',
                    type: 'floating',
                    markerEnd: { type: MarkerType.ArrowClosed }
                });
            });
            
            // Create edges from trigger to each referenced node in code.references (dashed lines)
            triggerNode.node.code.references.forEach((referencedNodeId) => {
                const edgeId = `${nodeId}-reference-${referencedNodeId}`;
                if(edgeIds.has(edgeId)) return;
                edgeIds.add(edgeId);
                
                edges.push({
                    id: edgeId,
                    source: referencedNodeId, // Reversed: from referenced node
                    sourceHandle: 'source',
                    target: nodeId, // Reversed: to referencing node
                    targetHandle: 'target',
                    type: 'floating',
                    markerEnd: { type: MarkerType.ArrowClosed },
                    style: { stroke: '#666', strokeWidth: 2, strokeDasharray: '5,5' } // Dashed line
                });
            });
        } else if (node.nodeType === "function") {
            const functionNode = node as WorkspaceNode<"function">;
            
            // Create edges from function to each referenced node in code.references (dashed lines)
            functionNode.node.code.references.forEach((referencedNodeId) => {
                const edgeId = `${nodeId}-reference-${referencedNodeId}`;
                if(edgeIds.has(edgeId)) return;
                edgeIds.add(edgeId);
                
                edges.push({
                    id: edgeId,
                    source: referencedNodeId, // Reversed: from referenced node
                    sourceHandle: 'source',
                    target: nodeId, // Reversed: to referencing node
                    targetHandle: 'target',
                    type: 'floating',
                    markerEnd: { type: MarkerType.ArrowClosed },
                    style: { stroke: '#666', strokeWidth: 2, strokeDasharray: '5,5' } // Dashed line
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
                nodeType: 'client',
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
                nodeType: 'multyx',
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

    // Extract edges from trigger conditions and code references
    const edges: Edge[] = useMemo(() => {
        return extractEdgesFromWorkflow(state);
    }, [state.nodes]);

    const edgeTypes: EdgeTypes = {
        floating: FloatingEdge as EdgeTypes["floating"],
    };
      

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
                edgeTypes={edgeTypes}
                connectionLineComponent={FloatingConnectionLine}
                className="bg-gray-50"
                proOptions={{ hideAttribution: true }}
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
        <div className="w-full h-full bg-m-primary-ultrashallow/20">
            <ReactFlowProvider>
                <GraphViewContent state={state} editor={editor} />
            </ReactFlowProvider>
        </div>
    );
}