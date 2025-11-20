import { useEditor } from "../../reducer/provider";
import { ReactFlow, Background, BackgroundVariant, type NodeProps, useReactFlow } from '@xyflow/react';
import { isBasisNodeType, isWorkflowInitiatorNodeType, TypeToBgColor, TypeToBorderColor, TypeToTextColor, isNodeType } from "../../utils";
import type { WorkspaceNode } from "../../reducer/types";
import { useEffect } from "react";
import { CustomControls } from "../controls";
import { getCircularPosition } from "./utils";

function CustomNode({ data }: NodeProps) {
    const { node, onNodeClick } = data as { node: WorkspaceNode, onNodeClick: () => void };
    const nodeTypeCapitalized = node.nodeType.charAt(0).toUpperCase() + node.nodeType.slice(1);
    
    return (
        <div 
            id={node.nodeType === "client" ? "client-node" : undefined}
            className={`px-4 py-2 font-header shadow-lg rounded-lg w-[120px] relative cursor-pointer hover:shadow-xl transition-shadow ${TypeToBgColor(nodeTypeCapitalized)} ${TypeToBorderColor(nodeTypeCapitalized)}`}
            onClick={() => onNodeClick?.()}
        >
            <div className={`text-sm font-medium truncate`}>
                {node.nodeName}
            </div>
            <div className={`ml-auto text-xs ${TypeToTextColor(nodeTypeCapitalized)}`}>
                {nodeTypeCapitalized}
            </div>
        </div>
    );
}

export default function BasisNodeflow() {
    const { state, editor } = useEditor();
    const { fitView, setViewport } = useReactFlow();
    const filteredNodes = Object.values(state.nodes).filter(x => 
        isBasisNodeType(x.nodeType) || isWorkflowInitiatorNodeType(x.nodeType) || isNodeType(x, "display")
    ) as WorkspaceNode[];
    
    const handleNodeClick = (node: WorkspaceNode) => {
        // For display nodes, open the display tab
        if (isNodeType(node, "display")) return editor.setActiveTab(node.nodeId);
        
        // For trigger or receiver nodes, open the workflow tab
        if (isWorkflowInitiatorNodeType(node.nodeType)) return editor.setActiveTab(node.nodeId);

        // For other nodes, open the node in the editor
        return editor.openNode(node.nodeId);
    };
    
    const nodes = filteredNodes.map((x, index) => {
        const position = getCircularPosition(index, filteredNodes.length);
        return {
            id: x.nodeId,
            type: 'custom',
            position,
            data: { node: x, onNodeClick: () => handleNodeClick(x) },
        };
    });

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

    return (
            <ReactFlow
                nodes={nodes}
                nodeTypes={{ custom: CustomNode }}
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
    );
}