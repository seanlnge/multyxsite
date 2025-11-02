"use client";

import React from "react";
import { HoverCard, HoverCardTrigger, HoverCardContent } from "~/app/components/ui/hover-card";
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
                className="min-w-48 p-0"
            >
                {/* Header */}
                <div className="px-3 py-2 border-b border-border">
                    <h3 className="text-sm font-medium">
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
                        className="w-full px-3 py-2 text-left hover:bg-accent flex items-center gap-3 text-sm"
                    >
                        Call
                    </button>
                )}
                
                {basisType === "display" && (
                    <button
                        onClick={() => handleActionClick("Director")}
                        className="w-full px-3 py-2 text-left hover:bg-accent flex items-center gap-3 text-sm"
                    >
                        Director
                    </button>
                )}
                
                {actions.map((action) => (
                    <button
                        key={action}
                        onClick={() => handleActionClick(action)}
                        className="w-full px-3 py-2 text-left hover:bg-accent flex items-center gap-3 text-sm"
                    >
                        {ACTION_LABELS[action] || action}
                    </button>
                ))}
            </HoverCardContent>
        </HoverCard>
    );
}