"use client";

import { useEffect } from "react";
import { ReactFlowProvider } from '@xyflow/react';
import { useEditor } from "../reducer/provider";

import '@xyflow/react/dist/style.css';
import { customStyles } from "./styles"; 
import { GraphTabs } from "./tabs";
import BasisNodeflow from "./basis/basis";
import WorkflowNodeflow from "./workflow/workflow";
import DisplayNodeflow from "./display/display";
import { isDisplayNodeType } from "../utils";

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

    // Determine the active tab type
    const getActiveTabType = () => {
        if (state.activeTab === "basis") return "basis";
        const tab = state.tabs[state.activeTab];
        if (!tab) return "basis";
        if (tab.type === "display") return "display";
        if (tab.type === "workflowGroup") return "workflow";
        return "basis";
    };

    const activeTabType = getActiveTabType();

    return (
        <ReactFlowProvider>
            <div className="w-full h-full flex flex-col">
                {/* Tab Navigation */}
                <GraphTabs 
                    activeTab={state.activeTab}
                    onTabChange={editor.setActiveTab}
                />
                
                {/* Graph View */}
                <div className="flex-1 relative overflow-hidden">
                    {activeTabType === "basis" ? (
                        <BasisNodeflow />
                    ) : activeTabType === "display" ? (
                        <DisplayNodeflow />
                    ) : (
                        <WorkflowNodeflow groupId={state.activeTab} />
                    )}
                </div>
            </div>
        </ReactFlowProvider>
    );
}
