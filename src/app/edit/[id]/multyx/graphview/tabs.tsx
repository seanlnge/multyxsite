"use client";

import { Button } from "@/components/ui/button";
import { useEditor } from "../reducer/provider";
import { isNodeType } from "../utils";
import { EllipsisVertical, Pin, Pencil, Trash, Box, Filter, ImagePlay } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "~/app/components/ui/dropdown-menu";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import type { WorkspaceNode } from "../reducer/types";
import { useState } from "react";
import { useTester } from "../tester/provider";

interface Tab {
    id: string;
    label: string;
    type: "basis" | "workflow" | "display";
    nodes: WorkspaceNode[];
}

interface GraphTabsProps {
    activeTab: string;
    onTabChange: (tabId: string) => void;
}

export function GraphTabs({ activeTab, onTabChange }: GraphTabsProps) {
    const { state, editor } = useEditor();
    const [tabFilter, setTabFilter] = useState<"all" | "workflow" | "display">("all");
    const tester = useTester();

    // Create workflow initiator tabs
    const workflowInitiators = Object.values(state.nodes).filter(node => 
        isNodeType(node, "trigger") || isNodeType(node, "receiver")
    );
    
    const workflowTabs: Tab[] = workflowInitiators.map(node => ({
        id: node.nodeId,
        label: node.nodeName,
        type: "workflow",
        nodes: node.node.workflowNodes.map(id => state.nodes[id]).filter((node): node is WorkspaceNode => node !== undefined)
    }));

    // Create display tabs
    const displayTabs: Tab[] = Object.values(state.nodes).filter(node => isNodeType(node, "display")).map(node => ({
        id: node.nodeId,
        label: node.nodeName,
        type: "display",
        nodes: node.node.children.map(id => state.nodes[id]).filter((node): node is WorkspaceNode => node !== undefined)
    }));
    
    // Combine workflow and display tabs, then filter based on tabFilter
    const scrollableTabs = [...workflowTabs, ...displayTabs].filter(tab => {
        if (tabFilter === "all") return true;
        return tab.type === tabFilter;
    });

    // Sort tabs: pinned tabs first, then unpinned
    const sortedTabs = [...scrollableTabs].sort((a, b) => {
        const aIsPinned = a.type === "workflow" && state.pinnedTabIds?.includes(a.id);
        const bIsPinned = b.type === "workflow" && state.pinnedTabIds?.includes(b.id);
        
        if (aIsPinned && !bIsPinned) return -1;
        if (!aIsPinned && bIsPinned) return 1;
        return 0;
    });

    return (
        <div id="graph-tabs" className="flex items-center bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            {/* Fixed Basis Tab Icon Button */}
            <Button
                variant="ghost"
                size="icon"
                className={`h-10 w-10 rounded-none border-r border-gray-200 dark:border-gray-700 ${
                    activeTab === "basis" && !tester.clientDisplayOpen
                        ? "bg-white dark:bg-gray-900 text-m-accent"
                        : "text-gray-600 dark:text-gray-300"
                }`}
                onClick={() => { onTabChange("basis"); tester.setClientDisplayOpen(false); }}
            >
                <Box className="w-5 h-5" />
            </Button>

            {/* Fixed Client Display Tab Icon Button */}
            <Button
                variant="ghost"
                size="icon"
                className={`h-10 w-10 rounded-none border-r border-gray-200 dark:border-gray-700 ${
                    tester.clientDisplayOpen
                        ? "bg-white dark:bg-gray-900 text-m-accent"
                        : "text-gray-600 dark:text-gray-300"
                }`}
                onClick={() => tester.setClientDisplayOpen(true)}
            >
                <ImagePlay className="w-5 h-5" />
            </Button>

            {/* Scrollable Tabs Area */}
            <ScrollArea className="flex-1 bg-gray-50 dark:bg-gray-900/50">
                <div className="flex items-center">
                    {sortedTabs.map((tab) => {
                        const isActive = activeTab === tab.id && !tester.clientDisplayOpen;
                        const isPinned = tab.type === "workflow" && state.pinnedTabIds?.includes(tab.id);
                        
                        return (
                            <div
                                key={tab.id}
                                id={tab.label == "Enter Username" ? "enter-username-tab" : tab.label == "Join" ? "join-tab" : tab.label == "User Clicks" ? "user-clicks-tab" : ""}
                                className={`flex items-center justify-between w-36 h-10 group border-r-2 border-gray-100 dark:border-gray-800 cursor-pointer transition-colors ${
                                    isActive
                                        ? "bg-white dark:bg-gray-900 border-b-2 border-m-accent"
                                        : "hover:bg-gray-50 dark:hover:bg-gray-700"
                                }`}
                                onClick={() => { onTabChange(tab.id); tester.setClientDisplayOpen(false); }}
                            >
                                <div className="flex items-center justify-center gap-1 flex-1 px-2">
                                    <span className={`truncate font-header max-w-20 text-sm ${
                                        isActive
                                            ? "text-m-accent font-medium"
                                            : "text-gray-600 dark:text-gray-300"
                                    }`}>
                                        {tab.label}
                                    </span>
                                    {isPinned && (
                                        <Pin className={`ml-1 w-3 h-3 shrink-0 ${
                                            isActive ? "text-m-accent" : "text-gray-500 dark:text-gray-400"
                                        }`} />
                                    )}
                                </div>
                                <DropdownMenu>
                                    <DropdownMenuTrigger
                                        asChild
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <button className={`h-full p-0 flex items-center justify-center ${
                                            isActive
                                                ? "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200" 
                                                : "text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                                        }`}>
                                            <EllipsisVertical className="w-4 h-4" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent className="dark:bg-m-primary-blueshift font-header dark:text-m-white">
                                        {tab.type === "workflow" ? (
                                            <>
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        const newName = prompt("Rename workflow initiator", tab.label);
                                                        if (newName?.trim()) {
                                                            editor.updateNodeName(tab.id, newName.trim());
                                                        }
                                                    }}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                    Change Name
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        if (confirm("Delete this workflow and all its nodes?")) {
                                                            editor.deleteTab(tab.id);
                                                            onTabChange("basis");
                                                        }
                                                    }}
                                                >
                                                    <Trash className="w-4 h-4" />
                                                    Delete Workflow
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() => editor.togglePinTab(tab.id)}
                                                >
                                                    <Pin className="w-4 h-4" />
                                                    {state.pinnedTabIds?.includes(tab.id) ? "Unpin Workflow" : "Pin Workflow"}
                                                </DropdownMenuItem>
                                            </>
                                        ) : (
                                            <DropdownMenuItem disabled>
                                                Display Tab
                                            </DropdownMenuItem>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        );
                    })}
                </div>
                <ScrollBar orientation="horizontal" className="h-1" />
            </ScrollArea>

            {/* Fixed Filter Button */}
            <DropdownMenu>
                <DropdownMenuTrigger id="graph-tabs-filter" asChild>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 rounded-none border-l border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300"
                    >
                        <Filter className="w-5 h-5" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent id="graph-tabs-filter-content" className="dark:bg-m-primary-blueshift font-header dark:text-m-white">
                    <DropdownMenuItem onClick={() => setTabFilter("all")}>
                        {tabFilter === "all" && "✓ "}All Tabs
                    </DropdownMenuItem>
                    <DropdownMenuItem id="workflow-tabs-filter" onClick={() => setTabFilter("workflow")}>
                        {tabFilter === "workflow" && "✓ "}Workflow Tabs
                    </DropdownMenuItem>
                    <DropdownMenuItem id="display-tabs-filter" onClick={() => setTabFilter("display")}>
                        {tabFilter === "display" && "✓ "}Display Tabs
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
