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

    // Get all groups that contain this node
    return (
        <div
            ref={menuRef}
            className="fixed z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1 min-w-48"
            style={{ left: x, top: y }}
        >
        </div>
    );
}
