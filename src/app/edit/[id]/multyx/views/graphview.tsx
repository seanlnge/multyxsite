"use client";

import { EditorState, EditorStateAPI } from "../editor";
import { useCallback, useMemo, useEffect } from "react";
import { 
    ReactFlow,
    Node, 
    Edge, 
    Background, 
    Controls,
    NodeTypes,
    useReactFlow,
    ReactFlowProvider,
    BackgroundVariant
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

// Custom node component
const CustomNode = ({ data }: { data: { label: string; nodeType: string } }) => {
    return (
        <div className="px-4 py-2 shadow-lg rounded-lg bg-white border-2 border-gray-200 min-w-[120px]">
            <div className="text-sm font-medium text-gray-900">{data.label}</div>
            <div className="text-xs text-gray-500 mt-1">{data.nodeType}</div>
        </div>
    );
};

const nodeTypes: NodeTypes = {
    custom: CustomNode,
};

function GraphViewContent({ state, editor }: { state: EditorState, editor: EditorStateAPI }) {
    const { setViewport } = useReactFlow();

    // Convert editor state nodes to ReactFlow nodes
    const nodes: Node[] = useMemo(() => {
        return Object.values(state.nodes).map((node, index) => ({
            id: node.nodeId,
            type: 'custom',
            position: {
                x: Math.random() * 800 + 100, // Random position between 100-900
                y: Math.random() * 600 + 100, // Random position between 100-700
            },
            data: {
                label: node.nodeName,
                nodeType: node.nodeType,
            },
        }));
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
                edges={[]} // No connections for now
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