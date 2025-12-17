"use client";

import { useEffect, useMemo, useRef } from "react";
import { Unlink, Unlink2, Trash2 } from "lucide-react";
import { useEditor } from "@edit/reducer/provider";
import type { WorkspaceNode } from "@edit/reducer/types";
import { Button } from "~/app/components/ui/button";
import { containsWorkflowNode, findWorkflowNode } from "@edit/workflow/ast";

interface ContextMenuProps {
    nodeId: string | null;
    position: { x: number; y: number } | null;
    onClose: () => void;
}

export function ContextMenu({ nodeId, position, onClose }: ContextMenuProps) {
    const { state, editor } = useEditor();
    const menuRef = useRef<HTMLDivElement>(null);

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose();
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                onClose();
            }
        };

        if (nodeId) {
            document.addEventListener("mousedown", handleClickOutside);
            document.addEventListener("keydown", handleEscape);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [nodeId, onClose]);

    // In the workflow graph, `nodeId` refers to a WORKFLOW AST node (not a workspace node entry in `state.nodes`).
    // Find the workflow head that contains it, then derive parent/child existence for the menu.
    const workflowLoc = useMemo(() => {
        if (!nodeId) return null;
        const workflowHeads = Object.values(state.nodes).filter(
            (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
        );
        for (const head of workflowHeads) {
            if (!containsWorkflowNode(head, nodeId)) continue;
            return { head, loc: findWorkflowNode(head, nodeId) };
        }
        return null;
    }, [state.nodes, nodeId]);

    if (!nodeId || !position) return null;

    const astNode = workflowLoc?.loc?.node;
    if (!astNode) return null;

    const hasParent = Boolean(workflowLoc.loc?.parent);
    const hasChildren = Array.isArray(astNode.body) && astNode.body.length > 0;

    const handleDisconnectFromParent = () => {
        editor.detachWorkflowNodeToHead(nodeId);
        onClose();
    };

    const handleDisconnectChildren = () => {
        editor.detachWorkflowChildrenToHeads(nodeId);
        onClose();
    };

    const handleDisconnectFromBoth = () => {
        // Detach children first (so we don't lose access if the node becomes a new head).
        editor.detachWorkflowChildrenToHeads(nodeId);
        editor.detachWorkflowNodeToHead(nodeId);
        onClose();
    };

    const handleDelete = () => {
        editor.deleteWorkflowNode(nodeId);
        onClose();
    };

    return (
        <div
            ref={menuRef}
            className="fixed z-50 w-56 rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-black shadow-lg p-1"
            style={{
                left: `${position.x}px`,
                top: `${position.y}px`,
            }}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
        >
            {hasParent && (
                <Button
                    variant="ghost"
                    className="w-full justify-start gap-2 text-sm font-normal hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={handleDisconnectFromParent}
                >
                    <Unlink className="h-4 w-4" />
                    Disconnect parent
                </Button>
            )}
            
            {hasChildren && (
                <Button
                    variant="ghost"
                    className="w-full justify-start gap-2 text-sm font-normal hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={handleDisconnectChildren}
                >
                    <Unlink className="h-4 w-4" />
                    Disconnect children
                </Button>
            )}
            
            {hasParent && hasChildren && (
                <Button
                    variant="ghost"
                    className="w-full justify-start gap-2 text-sm font-normal hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={handleDisconnectFromBoth}
                >
                    <Unlink2 className="h-4 w-4" />
                    Disconnect both
                </Button>
            )}
            
            <div className="my-1 h-px bg-gray-200 dark:bg-gray-800" />
            
            <Button
                variant="ghost"
                className="w-full justify-start gap-2 text-sm font-normal text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20"
                onClick={handleDelete}
            >
                <Trash2 className="h-4 w-4" />
                Delete
            </Button>
        </div>
    );
}

