"use client";

import { useEditor } from "../reducer/provider";
import { isNodeType } from "../utils";
import { EllipsisVertical, Pin, Pencil, Trash, Box } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "~/app/components/ui/dropdown-menu";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import type { WorkflowGroupTab } from "../reducer/types";
import { useEffect, useState } from "react";

interface GraphTabsProps {
    activeTab: string;
    onTabChange: (tabId: string) => void;
}

export function GraphTabs({ activeTab, onTabChange }: GraphTabsProps) {
    const { state, editor } = useEditor();
    const [hoverTab, setHoverTab] = useState<string | null>(null);

    useEffect(() => {
        const handleHover = (e: Event) => {
            const detail = (e as CustomEvent<{ tabId?: string | null }>).detail;
            setHoverTab(detail?.tabId ?? null);
        };
        const handleEnd = () => setHoverTab(null);
        window.addEventListener("head-drag-hover", handleHover as EventListener);
        window.addEventListener("head-drag-end", handleEnd);
        return () => {
            window.removeEventListener("head-drag-hover", handleHover as EventListener);
            window.removeEventListener("head-drag-end", handleEnd);
        };
    }, []);

    const workflowTabs = Object.values(state.tabs).filter(
        (tab): tab is WorkflowGroupTab => tab.type === "workflowGroup"
    );

    // Sort tabs: pinned tabs first, then unpinned
    const sortedTabs = [...workflowTabs].sort((a, b) => {
        const aIsPinned = state.pinnedTabIds?.includes(a.id);
        const bIsPinned = state.pinnedTabIds?.includes(b.id);
        
        if (aIsPinned && !bIsPinned) return -1;
        if (!aIsPinned && bIsPinned) return 1;
        return 0;
    });

    return (
        <div id="graph-tabs" className="flex items-center bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            {/* Scrollable Tabs Area */}
            <ScrollArea className="flex-1 bg-gray-50 dark:bg-gray-900/50">
                <div className="flex items-center">
                    {sortedTabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        const isPinned = state.pinnedTabIds?.includes(tab.id);
                        const headNames = tab.headIds.map(id => state.nodes[id]?.nodeName ?? id).filter(Boolean).join(", ");
                        
                        return (
                            <div
                                key={tab.id}
                                data-tab-id={tab.id}
                                id={tab.label == "Enter Username" ? "enter-username-tab" : tab.label == "Join" ? "join-tab" : tab.label == "User Clicks" ? "user-clicks-tab" : ""}
                                className={`flex items-center justify-between w-36 h-10 group border-r-2 border-gray-100 dark:border-gray-800 cursor-pointer transition-colors ${
                                    isActive
                                        ? "bg-white dark:bg-gray-900 border-b-2 border-m-accent"
                                        : "hover:bg-gray-50 dark:hover:bg-gray-700"
                                } ${hoverTab === tab.id ? "ring-2 ring-m-accent/40" : ""}`}
                                onClick={() => onTabChange(tab.id)}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setHoverTab(tab.id);
                                }}
                                onDragLeave={() => setHoverTab(null)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setHoverTab(null);
                                }}
                            >
                                <div className="flex items-center justify-center gap-1 flex-1 px-2">
                                    <span className={`truncate font-header max-w-20 text-sm ${
                                        isActive
                                            ? "text-m-accent font-medium"
                                            : "text-gray-600 dark:text-gray-300"
                                    }`}>
                                        {tab.label}
                                        {headNames && (
                                            <span className="block text-[11px] text-gray-500 dark:text-gray-400 font-normal truncate">
                                                {headNames}
                                            </span>
                                        )}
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
                                        {tab.type === "workflowGroup" ? (
                                            <>
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        const newName = prompt("Rename workflow group", tab.label);
                                                        if (newName?.trim()) {
                                                            editor.renameGroup(tab.id, newName.trim());
                                                        }
                                                    }}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                    Change Name
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        const availableHeads = Object.values(state.nodes).filter(n =>
                                                            isNodeType(n, "trigger") && !tab.headIds.includes(n.nodeId)
                                                        );
                                                        const choice = prompt(`Add head by node id:\n${availableHeads.map(h => `${h.nodeId} (${h.nodeName})`).join("\n")}`);
                                                        const targetId = choice?.trim();
                                                        if (targetId && state.nodes[targetId]) {
                                                            editor.addHeadToGroup(tab.id, targetId);
                                                        }
                                                    }}
                                                >
                                                    <Box className="w-4 h-4" />
                                                    Add Head
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        if (confirm("Delete this workflow group? Heads remain available.")) {
                                                            editor.deleteGroup(tab.id);
                                                            // Switch to first remaining tab
                                                            const remainingTabs = Object.keys(state.tabs).filter(id => id !== tab.id);
                                                            if (remainingTabs.length > 0) {
                                                                onTabChange(remainingTabs[0]!);
                                                            }
                                                        }
                                                    }}
                                                >
                                                    <Trash className="w-4 h-4" />
                                                    Delete Group
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() => editor.togglePinTab(tab.id)}
                                                >
                                                    <Pin className="w-4 h-4" />
                                                    {state.pinnedTabIds?.includes(tab.id) ? "Unpin Workflow" : "Pin Workflow"}
                                                </DropdownMenuItem>
                                            </>
                                        ) : null}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        );
                    })}
                </div>
                <ScrollBar orientation="horizontal" className="h-1" />
            </ScrollArea>
        </div>
    );
}
