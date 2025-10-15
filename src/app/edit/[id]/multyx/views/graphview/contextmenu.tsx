"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import { useEditor } from "../../reducer/provider";
import type { WorkspaceNode } from "../../reducer/types";

interface ContextMenuProps {
    x: number;
    y: number;
    nodeId: string;
    onClose: () => void;
}

export function ContextMenu({ x, y, nodeId, onClose }: ContextMenuProps) {
    const { state, editor } = useEditor();
    const [showAddSubmenu, setShowAddSubmenu] = useState(false);
    const [showRemoveSubmenu, setShowRemoveSubmenu] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const addSubmenuRef = useRef<HTMLDivElement>(null);
    const removeSubmenuRef = useRef<HTMLDivElement>(null);

    // Get all group nodes
    const groupNodes = Object.values(state.nodes).filter(node => node.nodeType === 'group');

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    // Close submenus when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (addSubmenuRef.current && !addSubmenuRef.current.contains(event.target as Node)) {
                setShowAddSubmenu(false);
            }
            if (removeSubmenuRef.current && !removeSubmenuRef.current.contains(event.target as Node)) {
                setShowRemoveSubmenu(false);
            }
        };

        if (showAddSubmenu || showRemoveSubmenu) {
            // Use a small delay to prevent immediate closing when hovering
            const timer = setTimeout(() => {
                document.addEventListener('mousedown', handleClickOutside);
            }, 100);
            return () => {
                clearTimeout(timer);
                document.removeEventListener('mousedown', handleClickOutside);
            };
        }
    }, [showAddSubmenu, showRemoveSubmenu]);

    const addToGroup = (groupId: string) => {
        editor.addNodeToGroup(groupId, nodeId);
        onClose();
    };

    const removeFromGroup = (groupId: string) => {
        editor.removeNodeFromGroup(groupId, nodeId);
        onClose();
    };

    // Check if node is already in any group
    const isNodeInGroup = (groupId: string) => {
        const groupNode = state.nodes[groupId];
        if (!groupNode || groupNode.nodeType !== 'group') return false;
        const group = groupNode.node as any;
        return group.references?.includes(nodeId) || false;
    };

    // Get all groups that contain this node
    const containingGroups = groupNodes.filter(groupNode => isNodeInGroup(groupNode.nodeId));

    return (
        <div
            ref={menuRef}
            className="fixed z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1 min-w-48"
            style={{ left: x, top: y }}
        >
            {/* Add to Group Section */}
            {groupNodes.filter(groupNode => groupNode.nodeId !== nodeId && !isNodeInGroup(groupNode.nodeId)).length > 0 && (
                <div className="relative">
                    <Button
                        variant="ghost"
                        className="w-full justify-between px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                        onMouseEnter={() => setShowAddSubmenu(true)}
                    >
                        Add to Group
                        <ChevronRight className="w-4 h-4" />
                    </Button>

                    {showAddSubmenu && (
                        <div
                            ref={addSubmenuRef}
                            className="absolute left-full top-0 ml-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1 min-w-48"
                            onMouseEnter={() => setShowAddSubmenu(true)}
                            onMouseLeave={() => setShowAddSubmenu(false)}
                        >
                            {groupNodes
                                .filter(groupNode => groupNode.nodeId !== nodeId && !isNodeInGroup(groupNode.nodeId))
                                .map(groupNode => (
                                    <Button
                                        key={groupNode.nodeId}
                                        variant="ghost"
                                        className="w-full justify-start px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                                        onClick={() => addToGroup(groupNode.nodeId)}
                                    >
                                        {groupNode.nodeName}
                                    </Button>
                                ))}
                        </div>
                    )}
                </div>
            )}

            {/* Remove from Group Section */}
            {containingGroups.length > 0 && (
                <div className="relative">
                    <Button
                        variant="ghost"
                        className="w-full justify-between px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                        onMouseEnter={() => setShowRemoveSubmenu(true)}
                    >
                        Remove from Group
                        <ChevronRight className="w-4 h-4" />
                    </Button>

                    {showRemoveSubmenu && (
                        <div
                            ref={removeSubmenuRef}
                            className="absolute left-full top-0 ml-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1 min-w-48"
                            onMouseEnter={() => setShowRemoveSubmenu(true)}
                            onMouseLeave={() => setShowRemoveSubmenu(false)}
                        >
                            {containingGroups.map(groupNode => (
                                <Button
                                    key={groupNode.nodeId}
                                    variant="ghost"
                                    className="w-full justify-start px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                                    onClick={() => removeFromGroup(groupNode.nodeId)}
                                >
                                    {groupNode.nodeName}
                                </Button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
