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
        
        // Check loop body connections
        if (n.nodeType === "loop" && (n.node as any).body === nodeId) {
            parentNodes.push(n);
        }
        
        // Check random case connections
        if (n.nodeType === "random") {
            const cases = (n.node as any).cases || [];
            if (cases.includes(nodeId)) {
                parentNodes.push(n);
            }
        }
    });

    // Find child nodes (nodes this node points to)
    const childNodes: WorkspaceNode[] = [];
    if ("then" in node.node && node.node.then) {
        const childNode = state.nodes[node.node.then];
        if (childNode) {
            childNodes.push(childNode);
        }
    }
    
    // Check loop body
    if (node.nodeType === "loop" && (node.node as any).body) {
        const bodyNode = state.nodes[(node.node as any).body];
        if (bodyNode) {
            childNodes.push(bodyNode);
        }
    }
    
    // Check random cases
    if (node.nodeType === "random") {
        const cases = (node.node as any).cases || [];
        cases.forEach((caseId: string) => {
            if (caseId) {
                const caseNode = state.nodes[caseId];
                if (caseNode) {
                    childNodes.push(caseNode);
                }
            }
        });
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
                editor.updateNode(parent.nodeId, {
                    node: { then: undefined } as any
                });
            } else if (parent.nodeType === "loop" && (parent.node as any).body === nodeId) {
                editor.updateNode(parent.nodeId, {
                    node: { body: undefined } as any
                });
            } else if (parent.nodeType === "random") {
                const cases = [...((parent.node as any).cases || [])];
                const index = cases.indexOf(nodeId);
                if (index !== -1) {
                    cases[index] = "";
                    editor.updateNode(parent.nodeId, {
                        node: { cases } as any
                    });
                }
            }
        });
        onClose();
    };

    const handleDisconnectFromChild = () => {
        if ("then" in node.node && node.node.then) {
            editor.updateNode(nodeId, {
                node: { then: undefined } as any
            });
        }
        if (node.nodeType === "loop" && (node.node as any).body) {
            editor.updateNode(nodeId, {
                node: { body: undefined } as any
            });
        }
        if (node.nodeType === "random") {
            editor.updateNode(nodeId, {
                node: { cases: [] } as any
            });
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
                        editor.updateNode(parent.nodeId, {
                            node: { then: child.nodeId }
                        })
                    } else if (isNodeType(parent, "loop") && parent.node.body === nodeId) {
                        // If this node is the loop body, connect the loop's body to the child
                        editor.updateNode(parent.nodeId, {
                            node: { body: child.nodeId }
                        });
                    } else if (isNodeType(parent, "random")) {
                        // If parent is random, replace this node with child in cases array
                        const cases = [...(parent.node.cases || [])];
                        const index = cases.indexOf(nodeId);
                        if (index !== -1) {
                            cases[index] = child.nodeId;
                            editor.updateNode(parent.nodeId, {
                                node: { cases } as any
                            });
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

