"use client";

import type { EditorState, EditorStateAPI } from "../../reducer/types";
import { useMemo, useEffect, useState } from "react";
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
import { 
    Circle, 
    Grid3X3, 
    Shuffle, 
    Layers,
    ZoomIn,
    ZoomOut,
    RotateCcw,
    ChevronLeft
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import '@xyflow/react/dist/style.css';
import { useEditor } from "../../reducer/provider";

// Custom CSS for dark mode controls
const customStyles = `
  .react-flow__controls {
    background: transparent !important;
  }
  
  .react-flow__controls button {
    background: white !important;
    border: 1px solid #e5e7eb !important;
    color: #374151 !important;
  }
  
  .dark .react-flow__controls button {
    background: black !important;
    border: 1px solid #374151 !important;
    color: #d1d5db !important;
  }
  
  .react-flow__controls button:hover {
    background: #f3f4f6 !important;
  }
  
  .dark .react-flow__controls button:hover {
    background: #374151 !important;
  }
`;
import { WorkspaceNode } from "~/server/db/schema";
import FloatingEdge from "./floatingedge";
import FloatingConnectionLine from "./floatingconnection";
import { MultyxTypeToColor } from "../../utils";

const hashNode = (nodeId: string) => {
    return nodeId.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

// Grid-based random positioning with overlap prevention
const getGridBasedRandomPosition = (nodeId: string, usedPositions: Set<string>, totalNodes: number) => {
    const hashInt = hashNode(nodeId);
    
    // Grid parameters
    const gridSize = 150; // Size of each grid cell
    const gridWidth = Math.ceil(Math.sqrt(totalNodes));
    
    // Try different grid positions until we find an unused one
    for (let attempt = 0; attempt < 100; attempt++) {
        // Use hash to determine grid position (0 to gridWidth exclusive)
        // 103/64 is a very good approximation of kmh/mph! so these numbers are good for random relative primes
        const gridX = Math.round(Math.sin(hashInt + attempt * 64) * gridWidth / 2);
        const gridY = Math.round(Math.sin(hashInt + attempt * 103) * gridWidth / 2);

        // Calculate actual position
        const finalX = gridX * gridSize;
        const finalY = gridY * gridSize;

        // Create a position key for overlap checking
        const positionKey = `${gridX},${gridY}`;
        
        if (!usedPositions.has(positionKey)) {
            usedPositions.add(positionKey);
            return { x: finalX, y: finalY };
        }
    }
    
    // Fallback: if we can't find a non-overlapping position, use a more spread out position
    const fallbackX = Math.sin(hashInt) * 600;
    const fallbackY = Math.cos(hashInt) * 600;
    return { x: fallbackX, y: fallbackY };
}

// Circular layout function
const getCircularPosition = (nodeId: string, total: number, radius: number = 200, indexSet: Set<number> = new Set()) => {
    let index = hashNode(nodeId) % total;

    let iterCount = 0;
    while(iterCount < 100) {
        index += 1;
        index %= total;
        iterCount++;

        if(!indexSet.has(index)) break;
    }
    indexSet.add(index);
    
    const angle = (index / total) * 2 * Math.PI;
    return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius
    };
}

// Grouped layout function
const getGroupedPosition = (node: any, index: number, nodesByType: any) => {
    const nodeType = node.nodeType;
    const typeIndex = Object.keys(nodesByType).indexOf(nodeType);
    const nodesInType = nodesByType[nodeType];
    const indexInType = nodesInType.findIndex((n: any) => n.nodeId === node.nodeId);
    
    // Position groups in a pattern
    const groupPositions = [
        { x: -300, y: -200 }, // triggers (top-left)
        { x: 300, y: -200 },  // interactive (top-right)
        { x: -300, y: 200 },  // functions (bottom-left)
        { x: 300, y: 200 },   // space (bottom-right)
        { x: 0, y: 0 },       // client/multyx (center)
    ];
    
    const basePos = groupPositions[typeIndex] || { x: 0, y: 0 };
    const spacing = 150;
    
    return {
        x: basePos.x + (indexInType * spacing) - ((nodesInType.length - 1) * spacing / 2),
        y: basePos.y
    };
}

// Custom node component
const CustomNode = ({ data, id }: { data: { label: string; nodeType: string; onNodeClick?: (nodeId: string) => void }, id: string }) => {
    const { setCenter, getInternalNode } = useReactFlow();
    
    const handleNodeDoubleClick = () => {
        // Center the node on the screen
        const internalNode = getInternalNode(id);
        if(internalNode) {
            const x = internalNode.position.x + (internalNode.measured?.width ?? 0) / 2;
            const y = internalNode.position.y + (internalNode.measured?.height ?? 0) / 2;
            setCenter(x, y, { duration: 800, zoom: 1.5 });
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
                    source: referencedNodeId,
                    sourceHandle: 'source',
                    target: nodeId,
                    targetHandle: 'target',
                    type: 'floating',
                    markerEnd: { type: MarkerType.ArrowClosed }
                });
            });
            
            // Create edges from trigger to each referenced node in code.references (dashed lines)
            // Get references from both the node's code object (existing) and state codes (new)
            const triggerCodeUuid = triggerNode.node.code.uuid;
            const triggerCode = state.codes[triggerCodeUuid];
            const nodeReferences = triggerNode.node.code.references || [];
            const stateReferences = triggerCode?.references || [];
            
            // Combine both sources of references, removing duplicates
            const allReferences = [...new Set([...nodeReferences, ...stateReferences])];
            
            allReferences.forEach((referencedNodeId) => {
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
                    style: { stroke: '#666', strokeDasharray: '5,5' } // Dashed line
                });
            });
        } else if (node.nodeType === "function") {
            const functionNode = node as WorkspaceNode<"function">;
            
            // Create edges from function to each referenced node in code.references (dashed lines)
            // Get references from both the node's code object (existing) and state codes (new)
            const functionCodeUuid = functionNode.node.code.uuid;
            const functionCode = state.codes[functionCodeUuid];
            const nodeReferences = functionNode.node.code.references || [];
            const stateReferences = functionCode?.references || [];
            
            // Combine both sources of references, removing duplicates
            const allReferences = [...new Set([...nodeReferences, ...stateReferences])];
            
            allReferences.forEach((referencedNodeId) => {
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
                    style: { stroke: '#666', strokeDasharray: '5,5' } // Dashed line
                });
            });
        } else if (node.nodeType === "interactive") {
            const interactiveNode = node as WorkspaceNode<"interactive">;
            
            // Create edges from interactive to each referenced node in all event codes (dashed lines)
            // Get references from all event codes (initialize, join, leave, update)
            const allEventCodes = [
                interactiveNode.node.events.initialize,
                interactiveNode.node.events.join,
                interactiveNode.node.events.leave,
                interactiveNode.node.events.update
            ];
            
            // Collect all references from all event codes
            const allReferences = new Set<string>();
            allEventCodes.forEach(eventCode => {
                if (eventCode.references) {
                    eventCode.references.forEach(ref => allReferences.add(ref));
                }
            });
            
            // Create edges for each referenced node
            allReferences.forEach((referencedNodeId) => {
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
                    style: { stroke: '#666', strokeDasharray: '5,5' } // Dashed line
                });
            });
        } else if (node.nodeType === "space") {
            const spaceNode = node as WorkspaceNode<"space">;
            
            // Create edges from space to each referenced node in code.references (dashed lines)
            // Get references from both the node's code object (existing) and state codes (new)
            const spaceCodeUuid = spaceNode.node.code.uuid;
            const spaceCode = state.codes[spaceCodeUuid];
            const nodeReferences = spaceNode.node.code.references || [];
            const stateReferences = spaceCode?.references || [];
            
            // Combine both sources of references, removing duplicates
            const allReferences = [...new Set([...nodeReferences, ...stateReferences])];
            
            allReferences.forEach((referencedNodeId) => {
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
                    style: { stroke: '#666', strokeDasharray: '5,5' } // Dashed line
                });
            });
        }
    });
    
    return edges;
};

// Custom control bar component
const CustomControls = () => {
    const { state, editor } = useEditor();
    const { zoomIn, zoomOut, fitView } = useReactFlow();
    const [controlsOpen, setControlsOpen] = useState(false);
    
    const layoutModes = [
        { 
            mode: "hierarchical" as const, 
            icon: Layers, 
            label: "Hierarchical",
            description: "Organize nodes in layers"
        },
        { 
            mode: "circular" as const, 
            icon: Circle, 
            label: "Circular",
            description: "Arrange nodes in a circle"
        },
        { 
            mode: "grouped" as const, 
            icon: Grid3X3, 
            label: "Grouped",
            description: "Group by node type"
        },
        { 
            mode: "random" as const, 
            icon: Shuffle, 
            label: "Random",
            description: "Random positioning"
        },
    ];
    
    return (
        <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2">
            {/* Layout Mode Controls */}
            <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-lg p-1.5 shadow-lg">
                <div className={`flex flex-row justify-between items-center text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 ${controlsOpen ? "px-1" : "px-0"}`}>
                    {controlsOpen && <span className="font-header">Layout</span>}
                    <Button variant="ghost" size="icon" className="text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 h-6 w-6 p-0" onClick={() => setControlsOpen(!controlsOpen)}>
                        <ChevronLeft className={`w-3 h-3 ${controlsOpen ? "rotate-180" : ""}`} />
                    </Button>
                </div>
                <div className="flex flex-col justify-center items-center gap-0.5">
                    {layoutModes.map(({ mode, icon: Icon, label, description }) => (
                        <Button
                            key={mode}
                            variant={state.layoutMode === mode ? "default" : "ghost"}
                            className={`${controlsOpen ? "justify-start" : "justify-center"} text-xs h-6 px-1 w-full ${
                                state.layoutMode === mode 
                                    ? "bg-blue-500 text-white hover:bg-blue-600" 
                                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                            }`}
                            onClick={() => editor.setLayoutMode(mode)}
                            title={description}
                        >
                            <Icon className="w-3 h-3" />
                            {controlsOpen ? label : ""}
                        </Button>
                    ))}
                </div>
            </div>
            
            {/* Zoom Controls */}
            <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-lg p-1.5 shadow-lg">
                <div className="flex flex-col justify-center items-center gap-0.5">
                    <Button
                        variant="ghost"
                        size="sm"
                        className={`${controlsOpen ? "justify-start" : "justify-center"} text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 h-6 w-full p-0`}
                        onClick={() => zoomIn()}
                        title="Zoom In"
                    >
                        <ZoomIn className="w-3 h-3" />
                        {controlsOpen ? "Zoom In" : ""}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className={`${controlsOpen ? "justify-start" : "justify-center"} text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 h-6 w-full p-0`}
                        onClick={() => zoomOut()}
                        title="Zoom Out"
                    >
                        <ZoomOut className="w-3 h-3" />
                        {controlsOpen ? "Zoom Out" : ""}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className={`${controlsOpen ? "justify-start" : "justify-center"} text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 h-6 w-full p-0`}
                        onClick={() => fitView({ padding: 0.2, duration: 600 })}
                        title="Fit View"
                    >
                        <RotateCcw className="w-3 h-3" />
                        {controlsOpen ? "Fit View" : ""}
                    </Button>
                </div>
            </div>
        </div>
    );
};

const extractNodesFromWorkflow = (state: EditorState, onNodeClick?: (nodeId: string) => void): Node[] => {
    const nodes = Object.values(state.nodes);
    
    // Group nodes by type
    const nodeTypes = {
        trigger: nodes.filter(n => n.nodeType === 'trigger'),
        interactive: nodes.filter(n => n.nodeType === 'interactive'),
        function: nodes.filter(n => n.nodeType === 'function'),
        space: nodes.filter(n => n.nodeType === 'space'),
    };
    
    const workflowNodes: Node[] = [];
    
    // Add system nodes first
    const systemNodes: Node[] = [
        {
            id: 'client',
            type: 'custom',
            position: { x: 0, y: 0 }, // Will be positioned based on layout mode
            data: {
                label: 'Client',
                nodeType: 'client',
            },
        },
        {
            id: 'multyx',
            type: 'custom',
            position: { x: 0, y: 0 }, // Will be positioned based on layout mode
            data: {
                label: 'Multyx',
                nodeType: 'multyx',
            },
        },
    ];
    
    // Position nodes based on layout mode
    switch (state.layoutMode) {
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
            
            // Position interactive nodes in the middle
            nodeTypes.interactive.forEach((node, index) => {
                const totalInteractive = nodeTypes.interactive.length;
                const startX = -(totalInteractive - 1) * horizontalSpacing / 2;
                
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
            
            // Position space nodes at the very bottom
            nodeTypes.space.forEach((node, index) => {
                const totalSpaces = nodeTypes.space.length;
                const startX = -(totalSpaces - 1) * horizontalSpacing / 2;
                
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
            
            // Position system nodes
            if (systemNodes[0]) systemNodes[0].position = { x: -400, y: 0 };
            if (systemNodes[1]) systemNodes[1].position = { x: 400, y: 0 };
            break;
        }
        
        case "circular": {
            const allNodes = [...nodes, ...systemNodes.map(n => ({ nodeId: n.id, nodeName: n.data.label, nodeType: n.data.nodeType }))];
            const radius = 200 + allNodes.length * 10;
            
            const indexSet = new Set<number>();
            allNodes.forEach((node) => {
                const position = getCircularPosition(node.nodeId, allNodes.length, radius, indexSet);
                
                if (node.nodeId === 'client' || node.nodeId === 'multyx') {
                    const systemNode = systemNodes.find(n => n.id === node.nodeId);
                    if (systemNode) {
                        systemNode.position = position;
                    }
                } else {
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
                }
            });
            break;
        }
        
        case "grouped": {
            const allNodesByType = {
                trigger: nodeTypes.trigger,
                interactive: nodeTypes.interactive,
                function: nodeTypes.function,
                space: nodeTypes.space,
                client: [{ nodeId: 'client', nodeName: 'Client', nodeType: 'client' }],
                multyx: [{ nodeId: 'multyx', nodeName: 'Multyx', nodeType: 'multyx' }],
            };
            
            const allNodes = [...nodes, ...systemNodes.map(n => ({ nodeId: n.id, nodeName: n.data.label, nodeType: n.data.nodeType }))];
            
            allNodes.forEach((node, index) => {
                const position = getGroupedPosition(node, index, allNodesByType);
                
                if (node.nodeId === 'client' || node.nodeId === 'multyx') {
                    const systemNode = systemNodes.find(n => n.id === node.nodeId);
                    if (systemNode) {
                        systemNode.position = position;
                    }
                } else {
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
                }
            });
            break;
        }
        
        case "random": {
            const allNodes = [...nodes, ...systemNodes.map(n => ({ nodeId: n.id, nodeName: n.data.label, nodeType: n.data.nodeType }))];
            const usedPositions = new Set<string>();
            
            allNodes.forEach((node) => {
                const position = getGridBasedRandomPosition(node.nodeId, usedPositions, allNodes.length);
                
                if (node.nodeId === 'client' || node.nodeId === 'multyx') {
                    const systemNode = systemNodes.find(n => n.id === node.nodeId);
                    if (systemNode) {
                        systemNode.position = position;
                    }
                } else {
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
                }
            });
            break;
        }
    }

    return [...workflowNodes, ...systemNodes];
};

function GraphViewContent() {
    const { state, editor } = useEditor();
    const { setViewport, fitView } = useReactFlow();

    // Inject custom styles for dark mode controls
    useEffect(() => {
        const style = document.createElement('style');
        style.textContent = customStyles;
        document.head.appendChild(style);
        
        return () => {
            document.head.removeChild(style);
        };
    }, []);

    // Convert editor state nodes to ReactFlow nodes
    const nodes: Node[] = useMemo(() => {
        return extractNodesFromWorkflow(state, editor.openNode);
    }, [state.nodes, state.layoutMode, editor.openNode]);

    // Extract edges from trigger conditions and code references
    const edges: Edge[] = useMemo(() => {
        return extractEdgesFromWorkflow(state);
    }, [state.nodes, state.codes]);

    const edgeTypes: EdgeTypes = {
        floating: FloatingEdge as EdgeTypes["floating"],
    };    

    // Fit view on mount and when layout mode changes
    useEffect(() => {
        // Use a small delay to ensure nodes are rendered
        const timer = setTimeout(() => {
            fitView({ padding: 0.2, duration: 600 });
        }, 100);
        
        return () => clearTimeout(timer);
    }, [fitView, state.layoutMode, state.nodes]);
      

    // Set camera position when component mounts or camera changes 
    useEffect(() => {
        setViewport({
            x: state.cameraX,
            y: state.cameraY,
            zoom: state.cameraZoom || 1,
        });
    }, [state.cameraX, state.cameraY, state.cameraZoom, setViewport]);

    return (
        <div className="w-full h-full relative">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                fitView
                edgeTypes={edgeTypes}
                connectionLineComponent={FloatingConnectionLine}
                className="bg-gray-50 dark:bg-gray-900"
                proOptions={{ hideAttribution: true }}
            >
                <Background 
                    variant={BackgroundVariant.Dots} 
                    gap={20} 
                    size={1}
                    color="#e5e7eb"
                    className="dark:opacity-30"
                />
                <CustomControls />
            </ReactFlow>
        </div>
    );
}

export default function GraphView() {
    return (
        <div className="w-full h-full bg-m-primary-ultrashallow/20">
            <ReactFlowProvider>
                <GraphViewContent />
            </ReactFlowProvider>
        </div>
    );
}