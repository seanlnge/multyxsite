"use client";

import { useMemo, useEffect } from "react";
import { 
    ReactFlow,
    Background,
    useReactFlow,
    ReactFlowProvider,
    BackgroundVariant,  
} from '@xyflow/react';
import type { Node, Edge } from '@xyflow/react';
import { useEditor } from "../../reducer/provider";

import '@xyflow/react/dist/style.css';
import FloatingConnectionLine from "./floatingconnection";
import { extractNodesFromWorkflow, nodeTypes } from "./nodes";
import { extractEdgesFromWorkflow, edgeTypes } from "./edges";
import { customStyles } from "./styles"; 
import { CustomControls } from "./controls";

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
        return extractNodesFromWorkflow(Object.values(state.nodes), state.layoutMode, editor.openNode);
    }, [state.nodes, state.layoutMode, editor.openNode]);

    // Extract edges from trigger conditions and code references
    const edges: Edge[] = useMemo(() => {
        const references = state.currentCode?.references ?? {};
        return extractEdgesFromWorkflow(Object.values(state.nodes), references);
    }, [state.nodes, state.currentCode?.references]);

    // Fit view on mount and when layout mode changes
    useEffect(() => {
        // Use a small delay to ensure nodes are rendered
        const timer = setTimeout(() => {
            void fitView({ padding: 0.2, duration: 600 });
        }, 100);
        
        return () => clearTimeout(timer);
    }, [fitView, state.layoutMode, state.nodes]);
      

    // Set camera position when component mounts or camera changes 
    useEffect(() => {
        void setViewport({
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