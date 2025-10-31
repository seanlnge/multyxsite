"use client";

import { useRef, useEffect } from "react";
import { useEditor } from "../reducer/provider";

const ACTIONS_BY_TYPE: Record<string, string[]> = {
    team: ["addClient", "removeClient", "addPublic", "removePublic", "getClient"],
    display: [], // Director action will create a Director node, not an Action node
    function: [], // Call action will create a Call node, not an Action node
    signal: ["sendTo"],
};

const ACTION_LABELS: Record<string, string> = {
    addClient: "Add Client",
    removeClient: "Remove Client",
    addPublic: "Add Public",
    removePublic: "Remove Public",
    getClient: "Get Client",
    sendTo: "Send To",
};

interface BasisActionMenuProps {
    basisType: "team" | "display" | "function" | "signal";
    onClose: () => void;
}

export default function BasisActionMenu({ basisType, onClose }: BasisActionMenuProps) {
    const { state, editor } = useEditor();
    const menuRef = useRef<HTMLDivElement>(null);
    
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
    
    const handleActionClick = (actionType: string) => {
        if (!state.activeWorkflow) return;
        
        // Get all basis nodes of this type
        const basisNodes = Object.values(state.nodes).filter(n => n.nodeType === basisType);
        if (basisNodes.length === 0) return;
        
        // Use the first available basis node (or we could let user select)
        const firstBasisNode = basisNodes[0];
        if (!firstBasisNode) return;
        
        // For specific actions, create appropriate workflow nodes
        if (basisType === "function" && actionType === "Call") {
            editor.createWorkflowNode("call", undefined, state.activeWorkflow, undefined);
        } else if (basisType === "display" && actionType === "Director") {
            editor.createWorkflowNode("director", undefined, state.activeWorkflow, undefined);
        } else {
            // Create an action node for other actions
            editor.createActionNode(basisType, firstBasisNode.nodeId, actionType, state.activeWorkflow);
        }
        
        onClose();
    };
    
    // Get actions for this basis type
    const actions = ACTIONS_BY_TYPE[basisType] || [];
    
    // Special handling for function and display
    if (basisType === "function") {
        return (
            <div
                ref={menuRef}
                onMouseLeave={onClose}
                className="absolute left-full ml-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-2 min-w-48 z-50"
            >
                <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Function Actions</h3>
                </div>
                <button
                    onClick={() => handleActionClick("Call")}
                    className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 text-sm"
                >
                    Call
                </button>
            </div>
        );
    }
    
    if (basisType === "display") {
        return (
            <div
                ref={menuRef}
                onMouseLeave={onClose}
                className="absolute left-full ml-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-2 min-w-48 z-50"
            >
                <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Display Actions</h3>
                </div>
                <button
                    onClick={() => handleActionClick("Director")}
                    className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 text-sm"
                >
                    Director
                </button>
            </div>
        );
    }
    
    if (actions.length === 0) {
        return null;
    }
    
    return (
        <div
            ref={menuRef}
            onMouseLeave={onClose}
            className="absolute left-full ml-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-2 min-w-48 z-50"
        >
            <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {basisType.charAt(0).toUpperCase() + basisType.slice(1)} Actions
                </h3>
            </div>
            {actions.map((action) => (
                <button
                    key={action}
                    onClick={() => handleActionClick(action)}
                    className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 text-sm"
                >
                    {ACTION_LABELS[action] || action}
                </button>
            ))}
        </div>
    );
}

