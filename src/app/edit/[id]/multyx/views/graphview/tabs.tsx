"use client";

import { Button } from "@/components/ui/button";
import { useEditor } from "../../reducer/provider";

interface Tab {
    id: string;
    label: string;
    type: "basis" | "workflow";
}

interface GraphTabsProps {
    activeTab: string;
    onTabChange: (tabId: string) => void;
}

export function GraphTabs({ activeTab, onTabChange }: GraphTabsProps) {
    const { state } = useEditor();
    
    // Create basis and workflow tabs
    const basisTab: Tab = {
        id: "basis",
        label: "Basis Nodes",
        type: "basis"
    };
    
    const workflowTab: Tab = {
        id: "workflow",
        label: "Workflow Nodes",
        type: "workflow"
    };
    
    const allTabs = [basisTab, workflowTab];
    
    return (
        <div className="flex items-center bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
            {allTabs.map((tab) => (
                <div
                    key={tab.id}
                    className={`flex items-center min-w-0 group ${
                        activeTab === tab.id
                            ? "bg-white dark:bg-gray-900 border-b-2 border-m-accent"
                            : "hover:bg-gray-50 dark:hover:bg-gray-700"
                    }`}
                >
                    <Button
                        variant="ghost"
                        className={`flex-1 min-w-0 px-4 py-2 h-10 group-hover:bg-gray-50 dark:group-hover:bg-gray-700 rounded-none border-0 ${
                            activeTab === tab.id
                                ? "text-m-accent font-medium"
                                : "text-gray-600 dark:text-gray-300"
                        }`}
                        onClick={() => onTabChange(tab.id)}
                    >
                        <span className="truncate max-w-32">{tab.label}</span>
                    </Button>
                </div>
            ))}
        </div>
    );
}
