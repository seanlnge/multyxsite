"use client";

import { useEffect, useRef } from "react";
import { Pencil, Unlink, Unlink2, Trash2 } from "lucide-react";
import { useEditor } from "../../reducer/provider";
import type { WorkspaceNode } from "../../reducer/types";
import { isNodeType, isWorkflowNodeType } from "../../utils";
import { Button } from "~/app/components/ui/button";

interface NodeContextMenuProps {
    nodeId: string | null;
    position: { x: number; y: number } | null;
    onClose: () => void;
}

export function NodeContextMenu({ nodeId, position, onClose }: NodeContextMenuProps) {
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

    if (!nodeId || !position) return null;

    const node = state.nodes[nodeId];
    if (!node || !isWorkflowNodeType(node.nodeType)) return null;

    // Find parent nodes (nodes that point to this node via "then")
    const parentNodes: WorkspaceNode[] = [];
    Object.values(state.nodes).forEach(n => {
        if (!isWorkflowNodeType(n.nodeType)) return;
        
        // Check regular "then" connections
        if ("then" in n.node && n.node.then === nodeId) {
            parentNodes.push(n);
        }
        
        // Check random case connections
        if (isNodeType(n, "random")) {
            if (n.node.cases.includes(nodeId)) parentNodes.push(n);
        }
        
        // Check sequential then array connections
        if (isNodeType(n, "sequential")) {
            if (n.node.then.includes(nodeId)) parentNodes.push(n);
        }
    });

    // Find child nodes (nodes this node points to)
    const childNodes: WorkspaceNode[] = [];
    if ("then" in node.node && typeof node.node.then === "string") {
        const childNode = state.nodes[node.node.then];
        if (childNode) {
            childNodes.push(childNode);
        }
    }

    // Check random cases
    if (isNodeType(node, "random")) {
        childNodes.push(...node.node.cases.map(id => state.nodes[id]).filter(x => x !== undefined));
    }
    
    // Check sequential then array
    if (isNodeType(node, "sequential")) {
        childNodes.push(...node.node.then.map(id => state.nodes[id]).filter(x => x !== undefined));
    }

    const hasParent = parentNodes.length > 0;
    const hasChild = childNodes.length > 0;

    const handleRename = () => {
        const newName = prompt("Enter new name:", node.nodeName);
        if (newName && newName.trim()) {
            editor.updateNodeName(nodeId, newName.trim());
        }
        onClose();
    };

    const handleDisconnectFromParent = () => {
        parentNodes.forEach(parent => {
            if ("then" in parent.node && parent.node.then === nodeId) {
                editor.updateNode(parent.nodeId, { node: { then: undefined } });
            } else if (isNodeType(parent, "random")) {
                const cases = [...parent.node.cases];
                const index = cases.indexOf(nodeId);
                if (index !== -1) {
                    cases.splice(index, 1);
                    editor.updateNode(parent.nodeId, { node: { cases } });
                }
            } else if (isNodeType(parent, "sequential")) {
                const thenArray = [...parent.node.then];
                const index = thenArray.indexOf(nodeId);
                if (index !== -1) {
                    thenArray.splice(index, 1);
                    editor.updateNode(parent.nodeId, { node: { then: thenArray } });
                }
            }
        });
        onClose();
    };

    const handleDisconnectFromChild = () => {
        if ("then" in node.node && typeof node.node.then === "string") {
            editor.updateNode(nodeId, { node: { then: undefined } });
        }
        if (isNodeType(node, "random")) {
            editor.updateNode(nodeId, { node: { cases: [] } });
        }
        if (isNodeType(node, "sequential")) {
            editor.updateNode(nodeId, { node: { then: [] } });
        }
        onClose();
    };

    const handleDisconnectFromBoth = () => {
        handleDisconnectFromParent();
        handleDisconnectFromChild();
    };

    const handleDelete = () => {
        if (confirm(`Are you sure you want to delete "${node.nodeName}"?`)) {
            // If there's only one child, connect all parents to that child before deleting
            if (childNodes.length === 1) {
                const child = childNodes[0]!;
                
                parentNodes.forEach(parent => {
                    // Connect parent to child
                    if ("then" in parent.node && parent.node.then === nodeId) {
                        editor.updateNode(parent.nodeId, { node: { then: child.nodeId } });
                    } else if (isNodeType(parent, "random")) {
                        // If parent is random, replace this node with child in cases array
                        const cases = [...parent.node.cases];
                        const index = cases.indexOf(nodeId);
                        if (index !== -1) {
                            cases.splice(index, 1);
                            editor.updateNode(parent.nodeId, { node: { cases } });
                        }
                    } else if (isNodeType(parent, "sequential")) {
                        // If parent is sequential, replace this node with child in then array
                        const thenArray = [...parent.node.then];
                        const index = thenArray.indexOf(nodeId);
                        if (index !== -1) {
                            thenArray.splice(index, 1);
                            editor.updateNode(parent.nodeId, { node: { then: thenArray } });
                        }
                    }
                });
            }
            
            editor.delete(nodeId);
        }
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
            <Button
                variant="ghost"
                className="w-full justify-start gap-2 text-sm font-normal hover:bg-gray-100 dark:hover:bg-gray-800"
                onClick={handleRename}
            >
                <Pencil className="h-4 w-4" />
                Rename
            </Button>
            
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
            
            {hasChild && (
                <Button
                    variant="ghost"
                    className="w-full justify-start gap-2 text-sm font-normal hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={handleDisconnectFromChild}
                >
                    <Unlink className="h-4 w-4" />
                    Disconnect child
                </Button>
            )}
            
            {hasParent && hasChild && (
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

