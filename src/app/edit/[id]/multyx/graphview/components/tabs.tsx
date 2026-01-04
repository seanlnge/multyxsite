"use client";

import { useEditor } from "../../reducer/provider";
import { isNodeType } from "../../utils";
import { EllipsisVertical, Pin, Pencil, Trash, Box } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "~/app/components/ui/dropdown-menu";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import type { Group } from "../../reducer/types";
import { useEffect, useState } from "react";

interface GraphTabsProps {
    activeGroup: string;
    onGroupChange: (groupId: string) => void;
}

export function GraphTabs({ activeGroup, onGroupChange }: GraphTabsProps) {
    const { state, editor } = useEditor();
    const [hoverGroup, setHoverGroup] = useState<string | null>(null);

    useEffect(() => {
        const handleHover = (e: Event) => {
            const detail = (e as CustomEvent<{ groupId?: string | null }>).detail;
            setHoverGroup(detail?.groupId ?? null);
        };
        const handleEnd = () => setHoverGroup(null);
        window.addEventListener("head-drag-hover", handleHover as EventListener);
        window.addEventListener("head-drag-end", handleEnd);
        return () => {
            window.removeEventListener("head-drag-hover", handleHover as EventListener);
            window.removeEventListener("head-drag-end", handleEnd);
        };
    }, []);

    const workflowGroups = Object.values(state.groups).filter(
        (group): group is Group => group.type === "group"
    );

    return (
        <div id="graph-tabs" className="flex items-center bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            {/* Scrollable Tabs Area */}
            <ScrollArea className="flex-1 bg-slate-200 dark:bg-gray-900/50">
                <div className="flex items-center">
                    {workflowGroups.map((group) => {
                        const isActive = activeGroup === group.id;
                        const isPinned = state.pinnedGroupIds?.includes(group.id);
                        const headNames = group.headIds.join(", ");
                        
                        return (
                            <div
                                key={group.id}
                                data-group-id={group.id}
                                id={group.label == "Enter Username" ? "enter-username-group" : group.label == "Join" ? "join-group" : group.label == "User Clicks" ? "user-clicks-group" : ""}
                                className={`flex items-center justify-between w-36 h-10 group border-r-2 border-gray-100 dark:border-gray-800 cursor-pointer transition-colors ${
                                    isActive
                                        ? "bg-white dark:bg-gray-900 border-b-2 border-m-accent"
                                        : "hover:bg-slate-300 dark:hover:bg-gray-700"
                                } ${hoverGroup === group.id ? "ring-2 ring-m-accent/40" : ""}`}
                                onClick={() => onGroupChange(group.id)}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setHoverGroup(group.id);
                                }}
                                onDragLeave={() => setHoverGroup(null)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setHoverGroup(null);
                                }}
                            >
                                <div className="flex items-center justify-center gap-1 flex-1 px-2">
                                    <span className={`truncate font-header max-w-20 text-sm ${
                                        isActive
                                            ? "text-m-accent font-medium"
                                            : "text-gray-600 dark:text-gray-300"
                                    }`}>
                                        {group.label}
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
                                        {group.type === "group" ? (
                                            <>
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                    const newName = prompt("Rename group", group.label);
                                                        if (newName?.trim()) {
                                                            editor.renameGroup(group.id, newName.trim());
                                                        }
                                                    }}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                    Change Name
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        const availableHeads = Object.values(state.nodes).filter(n =>
                                                            isNodeType(n, "workflow") && !group.headIds.includes(n.id)
                                                        );
                                                        const choice = prompt(`Add head by node id:\n${availableHeads.map(h => `${h.id}`).join("\n")}`);
                                                        const targetId = choice?.trim();
                                                        if (targetId && state.nodes[targetId]) {
                                                            editor.addHeadToGroup(group.id, targetId);
                                                        }
                                                    }}
                                                >
                                                    <Box className="w-4 h-4" />
                                                    Add Head
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        if (confirm("Delete this workflow group? Heads remain available.")) {
                                                            editor.deleteGroup(group.id);
                                                            // Switch to first remaining group
                                                            const remainingGroups = Object.keys(state.groups).filter(id => id !== group.id);
                                                            if (remainingGroups.length > 0) {
                                                                onGroupChange(remainingGroups[0]!);
                                                            }
                                                        }
                                                    }}
                                                >
                                                    <Trash className="w-4 h-4" />
                                                    Delete Group
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() => editor.togglePinGroup(group.id)}
                                                >
                                                    <Pin className="w-4 h-4" />
                                                    {state.pinnedGroupIds?.includes(group.id) ? "Unpin Workflow" : "Pin Workflow"}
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
