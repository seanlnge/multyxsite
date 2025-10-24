"use client";

import { useEffect } from "react";
import { ReactFlowProvider } from '@xyflow/react';
import { useEditor } from "../../reducer/provider";

import '@xyflow/react/dist/style.css';
import { customStyles } from "./styles"; 
import { GraphTabs } from "./tabs";
import BasisNodeflow from "./basis/basis";
import WorkflowNodeflow from "./workflow/workflow";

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
                    activeTab={state.activeTab}
                    onTabChange={editor.setActiveTab}
                />
                
                {/* Graph View */}
                <div className="flex-1 relative">
                    {state.activeTab === "basis" ? (
                        <BasisNodeflow />
                    ) : (
                        <WorkflowNodeflow initiatorId={state.activeTab} />
                    )}
                </div>
            </div>
        </ReactFlowProvider>
    );
}
