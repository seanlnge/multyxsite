import { ReactFlow, Background, BackgroundVariant, useReactFlow } from '@xyflow/react';
import { CustomControls } from '../controls';
import { useEditor } from '../../reducer/provider';
import { useEffect, useState } from 'react';
import { getVerticalWorkflowLayout } from './graphlayout';
import { nodeTypes } from './nodes';
import { CreateMenu } from "./createmenu";
import { extractWorkflowEdges } from './edges';
import { CustomEdge } from './customedge';
import { TooltipProvider } from "~/app/components/ui/tooltip";
import { NodeContextMenu } from './nodecontextmenu';
import { isNodeType } from '../../utils';
import { useDarkMode } from '~/app/components/hooks/use-darkmode';
import type { WorkspaceNode } from '../../reducer/types';
import { useTutorialContext } from '../../tutorial/provider';

const edgeTypes = {
    custom: CustomEdge,
};

interface WorkflowNodeflowProps {
    initiatorId: string;
}

export default function WorkflowNodeflow({ initiatorId }: WorkflowNodeflowProps) {
    const { state, editor } = useEditor();
    const { fitView, setViewport } = useReactFlow();
    const isDarkMode = useDarkMode();
    const { onMovePrevious, addTutorialEnforcement } = useTutorialContext();
    
    // Create menu state
    const [createMenuState, setCreateMenuState] = useState<{
        visible: boolean;
        sourceNodeId: string | null;
        targetNodeId: string | null;
    }>({
        visible: false,
        sourceNodeId: null,
        targetNodeId: null,
    });
    
    const openCreateMenu = (sourceNodeId: string, targetNodeId?: string) => {
        setCreateMenuState({ 
            visible: true,
            sourceNodeId: sourceNodeId,
            targetNodeId: targetNodeId ?? null
        });
    };
    
    const closeCreateMenu = () => {
        setCreateMenuState({ visible: false, sourceNodeId: null, targetNodeId: null });
    };
    
    onMovePrevious("create-menu-node", () => {
        setCreateMenuState({ visible: false, sourceNodeId: null, targetNodeId: null });
    });

    addTutorialEnforcement("create-menu-node", () => {
        return createMenuState.visible;
    }, [createMenuState.visible]);

    addTutorialEnforcement("create-menu-node-director", () => {
        return createMenuState.visible;
    }, [createMenuState.visible]);

    // Context menu state
    const [contextMenuState, setContextMenuState] = useState<{
        nodeId: string | null;
        position: { x: number; y: number } | null;
    }>({
        nodeId: null,
        position: null,
    });
    
    const closeContextMenu = () => {
        setContextMenuState({ nodeId: null, position: null });
    };
    
    // Get the initiator node
    const initiatorNode = state.nodes[initiatorId] as WorkspaceNode<"trigger" | "receiver">;
    
    // Set camera position when component mounts or camera changes 
    useEffect(() => {
        void setViewport({
            x: state.cameraX,
            y: state.cameraY,
            zoom: state.cameraZoom ?? 1,
        });
    }, [state.cameraX, state.cameraY, state.cameraZoom, setViewport]);
    
    // Fit view on mount and when nodes change
    useEffect(() => {
        // Use a small delay to ensure nodes are rendered
        const timer = setTimeout(() => {
            void fitView({ padding: 0.2, duration: 600 });
        }, 0);
        
        return () => clearTimeout(timer);
    }, [fitView, state.activeTab]);
    
    // Reload viewport when nodes/edges are added or removed
    useEffect(() => {
        const timer = setTimeout(() => {
            void fitView({ padding: 0.2, duration: 400 });
        }, 100);
        
        return () => clearTimeout(timer);
    }, [state.nodes, fitView]);
    
    if (!initiatorNode) {
        return <div className="flex items-center justify-center h-full">Initiator not found</div>;
    }
        
    // Get workflow nodes from initiator's workflowNodes array
    const workflowNodes = Object.values(state.nodes).filter(x => initiatorNode.node.workflowNodes.includes(x.nodeId));
    
    // Get all case nodes for race and switch nodes
    const caseNodes = Object.values(state.nodes).filter(x => 
        x.nodeType === 'raceCase' || x.nodeType === 'switchCase'
    );
    
    // Include the initiator node at the top
    const allWorkflowNodes = [initiatorNode, ...workflowNodes, ...caseNodes];
    
    // Create node data for layout algorithm
    const nodeData: Record<string, {
        node: typeof allWorkflowNodes[number];
        onNodeClick: (nodeId: string) => void;
        allNodes: typeof state.nodes;
        openCreateMenu: typeof openCreateMenu;
        edges: unknown[];
    }> = {};
    allWorkflowNodes.forEach(node => {
        nodeData[node.nodeId] = {
            node,
            onNodeClick: (nodeId: string) => {
                // Open the node modal for all workflow nodes
                editor.openNode(nodeId);
            },
            allNodes: state.nodes,
            openCreateMenu,
            edges: [], // Will be populated by extractWorkflowEdges
        };
    });
    
    // Use vertical layout algorithm
    let nodes = getVerticalWorkflowLayout(allWorkflowNodes, nodeData);
    
    // Create context block nodes and position them to the right of their owner nodes
    const contextBlocks = allWorkflowNodes.map(ownerNode => {
        if(!("context" in ownerNode.node && ownerNode.node.context !== undefined)) return null;
        const ownerPosition = nodes.find(n => n.id === ownerNode.nodeId)?.position;
        if (!ownerPosition) return null;
        
        const contextId = `${ownerNode.nodeId}-context`;
        const ownerWidth = 200; // Standard workflow node width
        const context = ownerNode.node.context;
        
        return {
            id: contextId,
            type: 'contextBlock',
            position: { 
                x: ownerPosition.x + ownerWidth, // No gap - directly next to workflow node
                y: ownerPosition.y 
            },
            draggable: false,
            selectable: false,
            data: {
                name: context.name,
                type: context.type,
                ownerNodeId: ownerNode.nodeId
            }
        };
    }).filter((node): node is NonNullable<typeof node> => node !== null);

    // Add additional context block nodes for receiver nodes (clientContext)
    const receiverNodes = allWorkflowNodes.filter(node => isNodeType(node, "receiver"));
    const receiverContextBlocks = receiverNodes.map(ownerNode => {
        const ownerPosition = nodes.find(n => n.id === ownerNode.nodeId)?.position;
        if (!ownerPosition) return null;
        
        const clientContextId = `${ownerNode.nodeId}-clientContext`;
        const ownerWidth = 200; // Standard workflow node width
        const contextBlockWidth = 56; // Context block width
        const ownerNodeData = ownerNode.node;
        const clientContext = ownerNodeData.clientContext;
        
        return {
            id: clientContextId,
            type: 'contextBlock',
            position: { 
                x: ownerPosition.x + ownerWidth + contextBlockWidth, // Position to the right of signal context block
                y: ownerPosition.y 
            },
            draggable: false,
            selectable: false,
            data: {
                name: clientContext.name,
                type: clientContext.type,
                ownerNodeId: ownerNode.nodeId
            }
        };
    }).filter(node => node !== null);
    
    // Add context block nodes to the nodes array
    nodes = [...nodes, ...contextBlocks, ...receiverContextBlocks];
    
    // Generate edges for workflow
    const edges = extractWorkflowEdges(allWorkflowNodes, openCreateMenu, isDarkMode);
    
    // Update node data with edges for case nodes
    allWorkflowNodes.forEach(node => {
        if (isNodeType(node, "raceCase") || isNodeType(node, "switchCase")) {
            nodeData[node.nodeId]!.edges = edges;
        }
    });

    // Handle node connections
    const onConnect = (params: { source: string; target: string }) => {
        const { source, target } = params;
        const sourceNode = state.nodes[source];
        const targetNode = state.nodes[target];
        
        // Prevent race/switch parent nodes from connecting directly
        if (sourceNode && (isNodeType(sourceNode, "race") || isNodeType(sourceNode, "switch"))) {
            console.error("Cannot connect from parent race/switch node. Connect from case nodes instead.");
            return;
        }
        
        // Validate case node connections
        if (targetNode) {
            if(isNodeType(targetNode, "raceCase")) {
                if (source !== targetNode.node.parentRaceId) {
                    console.error("Case nodes can only receive connections from their parent node.");
                    return;
                }
            } else if(isNodeType(targetNode, "switchCase")) {
                if (source !== targetNode.node.parentSwitchId) {
                    console.error("Case nodes can only receive connections from their parent node.");
                    return;
                }
            }
        }
        
        // Handle regular connections
        if (sourceNode) {
            // For sequential and random nodes, push to the array
            if (isNodeType(sourceNode, "sequential")) {
                editor.updateNode(source, { node: { then: [...sourceNode.node.then, target] } });
            } else if (isNodeType(sourceNode, "random")) {
                editor.updateNode(source, { node: { cases: [...sourceNode.node.cases, target], weight: [...sourceNode.node.weight, 1] } });
            } else {
                // For regular nodes, set then as a string
                editor.updateNode(source, { node: { then: target } });
            }
        }
    };
    
    // Handle node context menu
    const onNodeContextMenu = (event: React.MouseEvent, node: { id: string; type?: string }) => {
        event.preventDefault();
        
        // Don't show context menu for context block nodes
        if (node.type === 'contextBlock') {
            return;
        }
        
        // Use screen coordinates for fixed positioning
        setContextMenuState({
            nodeId: node.id,
            position: {
                x: event.clientX,
                y: event.clientY,
            },
        });
    };

    return (<>
        <TooltipProvider>
        <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onConnect={onConnect}
            onNodeContextMenu={onNodeContextMenu}
            onPaneContextMenu={(e) => {
                e.preventDefault();
                closeContextMenu();
            }}
            onPaneClick={closeContextMenu}
            className="bg-gray-50 dark:bg-gray-900"
            proOptions={{ hideAttribution: true }}
            defaultViewport={{ x: 0, y: 0, zoom: 1 }}
            id="graphview-reactflow"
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
        </TooltipProvider>
        
        {/* Create Menu */}
        <CreateMenu
            initiatorId={initiatorId}
            sourceNodeId={createMenuState.sourceNodeId ?? ""}
            targetNodeId={createMenuState.targetNodeId}
            onClose={closeCreateMenu}
            open={createMenuState.visible && !!createMenuState.sourceNodeId}
        />
        
        {/* Context Menu */}
        <NodeContextMenu
            nodeId={contextMenuState.nodeId}
            position={contextMenuState.position}
            onClose={closeContextMenu}
        />
    </>
    );
}