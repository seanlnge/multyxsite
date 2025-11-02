"use client";

import { Button } from "@/components/ui/button";
import { useEditor } from "../../reducer/provider";
import { isWorkflowInitiator } from "../../utils";
import { EllipsisVertical, Pin } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "~/app/components/ui/dropdown-menu";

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
    const { state, editor } = useEditor();
    
    // Create basis tab
    const basisTab: Tab = {
        id: "basis",
        label: "Nodes",
        type: "basis"
    };
    
    // Create workflow initiator tabs
    const workflowInitiators = Object.values(state.nodes).filter(node => 
        isWorkflowInitiator(node.nodeType)
    );
    
    const workflowTabs: Tab[] = workflowInitiators.map(node => ({
        id: node.nodeId,
        label: node.nodeName,
        type: "workflow" as const
    }));
    
    const allTabs = [basisTab, ...workflowTabs];

    return (
        <div className="flex items-center bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
            {allTabs.map((tab, index) => (
                <div
                    key={tab.id}
                    className={`flex items-center min-w-32 group ${
                        activeTab === tab.id
                            ? "bg-white dark:bg-gray-900 border-b-2 border-m-accent"
                            : "hover:bg-gray-50 dark:hover:bg-gray-700"
                    }`}
                >
                    <Button
                        variant="ghost"
                        className={`flex-1 min-w-32 px-4 py-2 h-10 group-hover:bg-gray-50 dark:group-hover:bg-gray-700 rounded-none border-0 ${
                            activeTab === tab.id
                                ? "text-m-accent font-medium"
                                : "text-gray-600 dark:text-gray-300"
                        }`}
                        onClick={() => onTabChange(tab.id)}
                    >
                        <span className="truncate max-w-28 flex items-center gap-1">
                            {tab.label}
                            {tab.type === "workflow" && state.pinnedWorkflowIds?.includes(tab.id) && (
                                <Pin className="w-3 h-3 text-m-accent" />
                            )}
                        </span>
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger>
                            <EllipsisVertical className="w-4 h-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            {tab.type === "workflow" ? (
                                <>
                                    <DropdownMenuItem
                                        onClick={() => {
                                            const newName = prompt("Rename workflow initiator", tab.label);
                                            if (newName && newName.trim()) {
                                                editor.updateNodeName(tab.id, newName.trim());
                                            }
                                        }}
                                    >
                                        Change Name
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={() => {
                                            if (confirm("Delete this workflow and all its nodes?")) {
                                                editor.deleteWorkflow(tab.id);
                                                onTabChange("basis");
                                            }
                                        }}
                                    >
                                        Delete Workflow
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={() => editor.togglePinWorkflow(tab.id)}
                                    >
                                        {state.pinnedWorkflowIds?.includes(tab.id) ? "Unpin" : "Pin"}
                                    </DropdownMenuItem>
                                </>
                            ) : (
                                <DropdownMenuItem disabled>
                                    Basis Tab
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            ))}
        </div>
    );
}
