"use client";

import React from "react";
import { HoverCard, HoverCardTrigger, HoverCardContent } from "~/app/components/ui/hover-card";
import { useEditor } from "../reducer/provider";
import { ACTIONS_BY_TYPE, ACTION_LABELS } from "../nodes/nodeInfo";

interface BasisActionMenuProps {
    basisType: "team" | "display" | "function" | "signal";
    children: React.ReactNode;
}

export default function BasisActionMenu({ basisType, children }: BasisActionMenuProps) {
    const { state, editor } = useEditor();
    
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
    };
    
    // Get actions for this basis type
    const actions = ACTIONS_BY_TYPE[basisType] || [];
    
    // Don't render menu if no actions
    if (!(basisType === "function" || basisType === "display") && actions.length === 0) {
        return <>{children}</>;
    }
    
    return (
        <HoverCard openDelay={0} closeDelay={100}>
            <HoverCardTrigger asChild>
                {children}
            </HoverCardTrigger>
            <HoverCardContent 
                side="left"
                align="start"
                sideOffset={8}
                className="min-w-48 p-0 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
            >
                {/* Header */}
                <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {basisType === "function" 
                            ? "Function Actions"
                            : basisType === "display"
                            ? "Display Actions"
                            : `${basisType.charAt(0).toUpperCase() + basisType.slice(1)} Actions`}
                    </h3>
                </div>
                
                {/* Actions */}
                {basisType === "function" && (
                    <button
                        onClick={() => handleActionClick("Call")}
                        className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 text-sm text-gray-900 dark:text-gray-100"
                    >
                        Call
                    </button>
                )}
                
                {basisType === "display" && (
                    <button
                        onClick={() => handleActionClick("Director")}
                        className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 text-sm text-gray-900 dark:text-gray-100"
                    >
                        Director
                    </button>
                )}
                
                {actions.map((action) => (
                    <button
                        key={action}
                        onClick={() => handleActionClick(action)}
                        className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 text-sm text-gray-900 dark:text-gray-100"
                    >
                        {ACTION_LABELS[action] || action}
                    </button>
                ))}
            </HoverCardContent>
        </HoverCard>
    );
}