"use client";

import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { useEditor } from "../../reducer/provider";
import type { WorkspaceNode } from "../../reducer/types";

interface Tab {
    id: string;
    label: string;
    type: "main" | "group";
    groupId?: string;
}

interface GraphTabsProps {
    activeTab: string;
    onTabChange: (tabId: string) => void;
}

export function GraphTabs({ activeTab, onTabChange }: GraphTabsProps) {
    const { state } = useEditor();
    
    // Create tabs for all groups
    const groupTabs: Tab[] = Object.values(state.nodes)
        .filter(node => node.nodeType === 'group')
        .map(groupNode => ({
            id: `group-${groupNode.nodeId}`,
            label: groupNode.nodeName,
            type: "group" as const,
            groupId: groupNode.nodeId
        }));
    
    // Create main tab
    const mainTab: Tab = {
        id: "main",
        label: "All Nodes",
        type: "main"
    };
    
    const allTabs = [mainTab, ...groupTabs];
    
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
                    
                    {/* Close button for group tabs */}
                    {tab.type === "group" && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="opacity-0 group-hover:opacity-100 hover:bg-red-100 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 p-1 h-6 w-6 rounded-none"
                            onClick={(e) => {
                                e.stopPropagation();
                                // TODO: Implement close tab functionality
                            }}
                        >
                            <X className="w-3 h-3" />
                        </Button>
                    )}
                </div>
            ))}
        </div>
    );
}
