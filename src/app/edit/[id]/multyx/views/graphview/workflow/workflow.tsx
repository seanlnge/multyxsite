import { ReactFlow, Background, BackgroundVariant, useReactFlow } from '@xyflow/react';
import { CustomControls } from '../controls';
import { useEditor } from '../../../reducer/provider';
import { useEffect, useState } from 'react';
import { getVerticalWorkflowLayout } from './layout';
import { nodeTypes } from './nodes';
import { CreateMenu } from "./createmenu";
import { extractWorkflowEdges } from './edges';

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
    }>({
        visible: false,
        x: 0,
        y: 0,
        sourceNodeId: null,
    });
    
    const openCreateMenu = (x: number, y: number, sourceNodeId: string) => {
        setCreateMenuState({ visible: true, x, y, sourceNodeId });
    };
    
    const closeCreateMenu = () => {
        setCreateMenuState({ visible: false, x: 0, y: 0, sourceNodeId: null });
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
    
    // Include the initiator node at the top
    const allWorkflowNodes = [initiatorNode, ...workflowNodes];
    
    // Create node data for layout algorithm
    const nodeData: Record<string, any> = {};
    allWorkflowNodes.forEach(node => {
        nodeData[node.nodeId] = {
            node,
            onNodeClick: (nodeId: string) => editor.openNode(nodeId),
            allNodes: state.nodes,
            openCreateMenu,
        };
    });
    
    // Use vertical layout algorithm
    const nodes = getVerticalWorkflowLayout(allWorkflowNodes, nodeData);
    
    // Generate edges for workflow
    const edges = extractWorkflowEdges(allWorkflowNodes);

    // Handle node connections
    const onConnect = (params: any) => {
        const { source, target } = params;
        if (source && target) {
            editor.updateNodeConnection(source, target);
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

    return (<>
        <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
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
        
        {/* Create Menu */}
        {createMenuState.visible && createMenuState.sourceNodeId && (
            <CreateMenu
                x={createMenuState.x}
                y={createMenuState.y}
                sourceNodeId={createMenuState.sourceNodeId}
                onClose={closeCreateMenu}
                onNodeCreated={(nodeId: string) => {
                    // Node creation is handled in the CreateMenu component
                }}
            />
        )}
    </>
    );
}