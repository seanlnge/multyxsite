"use client";

import { useEffect } from "react";
import { ReactFlowProvider } from '@xyflow/react';
import { useEditor } from "../reducer/provider";

import '@xyflow/react/dist/style.css';
import { customStyles } from "./styles"; 
import { GraphTabs } from "./components/tabs";
import WorkflowNodeflow from "./workflow";

export default function GraphView() {
    const { state, editor } = useEditor();

    // Inject custom styles for dark mode controls
    useEffect(() => {
        const style = document.createElement('style');
        style.textContent = customStyles;
        document.head.appendChild(style);
        
        return () => {
            document.head.removeChild(style);
        };
    }, []);

    return (
        <ReactFlowProvider>
            <div className="w-full h-full flex flex-col">
                {/* Tab Navigation */}
                <GraphTabs 
                    activeGroup={state.activeGroup}
                    onGroupChange={editor.setActiveGroup}
                />
                
                {/* Graph View */}
                <div className="flex-1 relative overflow-hidden">
                    <WorkflowNodeflow groupId={state.activeGroup} />
                </div>
            </div>
        </ReactFlowProvider>
    );
}
