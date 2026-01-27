"use client";

import { useEffect, useMemo, useRef } from "react";
import { Unlink, Unlink2, Trash2, Copy } from "lucide-react";
import { useEditor } from "@edit/reducer/provider";
import type { WorkspaceNode } from "@edit/reducer/types";
import { Button } from "~/app/components/ui/button";
import { containsWorkflowNode, findWorkflowNode } from "@edit/workflow/ast";

interface ContextMenuProps {
    nodeId: string | null;
    position: { x: number; y: number } | null;
    nodePosition: { x: number; y: number } | null;
    allNodePositions: Record<string, { x: number; y: number }> | null;
    onClose: () => void;
}

export function ContextMenu({ nodeId, position, nodePosition, allNodePositions, onClose }: ContextMenuProps) {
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
    const isLastChild = workflowLoc.loc?.parent 
        ? workflowLoc.loc.parentIndex === workflowLoc.loc.parent.body.length - 1
        : true;

    const handleDisconnectSelf = () => {
        if (nodeId) {
            editor.detachWorkflowNodeToHead(nodeId, nodePosition?.x, nodePosition?.y);
        }
        onClose();
    };

    const handleDisconnectSubsequent = () => {
        if (nodeId) {
            editor.detachWorkflowSubsequentToHeads(nodeId, allNodePositions ?? undefined);
        }
        onClose();
    };

    const handleDeleteSelf = () => {
        if (nodeId) {
            editor.deleteWorkflowNode(nodeId);
        }
        onClose();
    };

    const handleDeleteSubsequent = () => {
        if (nodeId) {
            editor.deleteWorkflowSubsequent(nodeId);
        }
        onClose();
    };

    const handleCopySelf = () => {
        if (nodeId && nodePosition) {
            editor.copyWorkflowNodeToHead(nodeId, nodePosition.x, nodePosition.y);
        }
        onClose();
    };

    const handleRemoveAllParameters = () => {
        if (nodeId) {
            editor.clearWorkflowNodeParameters(nodeId);
        }
        onClose();
    };

    const hasParameters = (astNode.parameters?.length ?? 0) > 0;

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
                    onClick={handleDisconnectSelf}
                >
                    <Unlink className="h-4 w-4" />
                    Disconnect self
                </Button>
            )}

            {hasParent && !isLastChild && (
                <Button
                    variant="ghost"
                    className="w-full justify-start gap-2 text-sm font-normal hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={handleDisconnectSubsequent}
                >
                    <Unlink2 className="h-4 w-4" />
                    Disconnect subsequent
                </Button>
            )}

            {hasParameters && (
                <>
                    <div className="my-1 h-px bg-gray-200 dark:bg-gray-800" />
                    <Button
                        variant="ghost"
                        className="w-full justify-start gap-2 text-sm font-normal hover:bg-gray-100 dark:hover:bg-gray-800"
                        onClick={handleRemoveAllParameters}
                    >
                        <Unlink2 className="h-4 w-4" />
                        Remove all parameters
                    </Button>
                </>
            )}

            <div className="my-1 h-px bg-gray-200 dark:bg-gray-800" />

            <Button
                variant="ghost"
                className="w-full justify-start gap-2 text-sm font-normal text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20"
                onClick={handleDeleteSelf}
            >
                <Trash2 className="h-4 w-4" />
                Delete self
            </Button>

            {hasParent && !isLastChild && (
                <Button
                    variant="ghost"
                    className="w-full justify-start gap-2 text-sm font-normal text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20"
                    onClick={handleDeleteSubsequent}
                >
                    <Trash2 className="h-4 w-4" />
                    Delete subsequent
                </Button>
            )}

            <div className="my-1 h-px bg-gray-200 dark:bg-gray-800" />

            <Button
                variant="ghost"
                className="w-full justify-start gap-2 text-sm font-normal hover:bg-gray-100 dark:hover:bg-gray-800"
                onClick={handleCopySelf}
            >
                <Copy className="h-4 w-4" />
                Copy self
            </Button>
        </div>
    );
}

