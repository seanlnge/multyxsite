import { ReactFlow, Background, BackgroundVariant, useReactFlow } from '@xyflow/react';
import { CustomControls } from '../controls';
import { useEditor } from '../../../reducer/provider';
import { useEffect, useState } from 'react';
import { getVerticalWorkflowLayout } from './layout';
import { nodeTypes } from './nodes';
import { CreateMenu } from "./createmenu";
import { extractWorkflowEdges } from './edges';
import { CustomEdge } from './customedge';
import { TooltipProvider } from "~/app/components/ui/tooltip";

const edgeTypes = {
    custom: CustomEdge,
};

interface WorkflowNodeflowProps {
    initiatorId: string;
}

export default function WorkflowNodeflow({ initiatorId }: WorkflowNodeflowProps) {
    const { state, editor } = useEditor();
    const { fitView, setViewport } = useReactFlow();
    
    // Create menu state
    const [createMenuState, setCreateMenuState] = useState<{
        visible: boolean;
        x: number;
        y: number;
        sourceNodeId: string | null;
        targetNodeId: string | null;
    }>({
        visible: false,
        x: 0,
        y: 0,
        sourceNodeId: null,
        targetNodeId: null,
    });
    
    const openCreateMenu = (x: number, y: number, sourceNodeId: string, targetNodeId?: string) => {
        setCreateMenuState({ 
            visible: true, 
            x, 
            y, 
            sourceNodeId: sourceNodeId,
            targetNodeId: targetNodeId || null
        });
    };
    
    const closeCreateMenu = () => {
        setCreateMenuState({ visible: false, x: 0, y: 0, sourceNodeId: null, targetNodeId: null });
    };
    
    // Get the initiator node
    const initiatorNode = state.nodes[initiatorId];
    if (!initiatorNode) {
        return <div className="flex items-center justify-center h-full">Initiator not found</div>;
    }
    
    // Get workflow nodes from initiator's workflowNodes array
    const workflowNodeIds = (initiatorNode.node as any).workflowNodes || [];
    const workflowNodes = Object.values(state.nodes).filter(x => 
        workflowNodeIds.includes(x.nodeId)
    );
    
    // Get all case nodes for race and switch nodes
    const caseNodes = Object.values(state.nodes).filter(x => 
        x.nodeType === 'raceCase' || x.nodeType === 'switchCase'
    );
    
    // Include the initiator node at the top
    const allWorkflowNodes = [initiatorNode, ...workflowNodes, ...caseNodes];
    
    // Create node data for layout algorithm
    const nodeData: Record<string, any> = {};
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
    
    // Add context block nodes for nodes that have context
    const contextBlockNodes = allWorkflowNodes.filter(node => {
        const nodeData = node.node as any;
        return nodeData.context && nodeData.context.name;
    });
    
    // Create context block nodes and position them to the right of their owner nodes
    const contextBlocks: any[] = contextBlockNodes.map(ownerNode => {
        const ownerPosition = nodes.find(n => n.id === ownerNode.nodeId)?.position;
        if (!ownerPosition) return null;
        
        const contextId = `${ownerNode.nodeId}-context`;
        const ownerWidth = 200; // Standard workflow node width
        
        return {
            id: contextId,
            type: 'contextBlock',
            position: { 
                x: ownerPosition.x + ownerWidth + 10, // 10px gap to the right
                y: ownerPosition.y 
            },
            draggable: false,
            selectable: false,
            data: {
                name: (ownerNode.node as any).context.name,
                type: (ownerNode.node as any).context.type,
                ownerNodeId: ownerNode.nodeId
            }
        };
    }).filter(Boolean);
    
    // Add context block nodes to the nodes array
    nodes = [...nodes, ...contextBlocks];
    
    // Generate edges for workflow
    const edges = extractWorkflowEdges(allWorkflowNodes, openCreateMenu);
    
    // Update node data with edges for case nodes
    allWorkflowNodes.forEach(node => {
        if (node.nodeType === 'raceCase' || node.nodeType === 'switchCase') {
            nodeData[node.nodeId].edges = edges;
        }
    });

    // Handle node connections
    const onConnect = (params: any) => {
        const { source, target } = params;
        const sourceNode = state.nodes[source];
        const targetNode = state.nodes[target];
        
        // Prevent race/switch parent nodes from connecting directly
        if (sourceNode && (sourceNode.nodeType === 'race' || sourceNode.nodeType === 'switch')) {
            console.error("Cannot connect from parent race/switch node. Connect from case nodes instead.");
            return;
        }
        
        // Validate case node connections
        if (targetNode && (targetNode.nodeType === 'raceCase' || targetNode.nodeType === 'switchCase')) {
            const parentId = (targetNode.node as any).parentRaceId || (targetNode.node as any).parentSwitchId;
            if (source !== parentId) {
                console.error("Case nodes can only receive connections from their parent node.");
                return;
            }
        }
        
        // Handle regular connections
        if (sourceNode && "then" in sourceNode.node) {
            editor.updateNode(source, {
                node: {
                    then: target
                } as any
            });
        }
    };

    // Set camera position when component mounts or camera changes 
    useEffect(() => {
        void setViewport({
            x: state.cameraX,
            y: state.cameraY,
            zoom: state.cameraZoom || 1,
        });
    }, [state.cameraX, state.cameraY, state.cameraZoom, setViewport]);
    
    // Fit view on mount and when nodes change
    useEffect(() => {
        // Use a small delay to ensure nodes are rendered
        const timer = setTimeout(() => {
            void fitView({ padding: 0.2, duration: 600 });
        }, 0);
        
        return () => clearTimeout(timer);
    }, [fitView]);
    
    // Reload viewport when nodes/edges are added or removed
    useEffect(() => {
        const timer = setTimeout(() => {
            void fitView({ padding: 0.2, duration: 400 });
        }, 100);
        
        return () => clearTimeout(timer);
    }, [nodes.length, edges.length, fitView]);

    return (<>
        <TooltipProvider>
        <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onConnect={onConnect}
            className="bg-gray-50 dark:bg-gray-900"
            proOptions={{ hideAttribution: true }}
            defaultViewport={{ x: 0, y: 0, zoom: 1 }}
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
            x={createMenuState.x}
            y={createMenuState.y}
            sourceNodeId={createMenuState.sourceNodeId || ""}
            targetNodeId={createMenuState.targetNodeId}
            onClose={closeCreateMenu}
            open={createMenuState.visible && !!createMenuState.sourceNodeId}
        />
    </>
    );
}