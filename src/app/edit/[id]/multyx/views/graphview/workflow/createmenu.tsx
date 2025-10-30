"use client";

import { useRef, useEffect } from "react";
import { Braces, Timer, GitBranch, SquareFunction } from "lucide-react";
import { useEditor } from "../../../reducer/provider";

interface CreateMenuProps {
    x: number;
    y: number;
    sourceNodeId: string;
    targetNodeId: string | null;
    onClose: () => void;
    initiatorId: string;
}

export function CreateMenu({ x, y, sourceNodeId, targetNodeId, onClose, initiatorId }: CreateMenuProps) {
    const { editor } = useEditor();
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

    

    const nodeTypes = [
        {
            type: "call" as const,
            label: "Call",
            icon: SquareFunction,
            description: "Call a function"
        },
        {
            type: "race" as const,
            label: "Race",
            icon: Timer,
            description: "Race multiple functions"
        },
        {
            type: "switch" as const,
            label: "Switch",
            icon: GitBranch,
            description: "Switch based on condition"
        },
        {
            type: "loop" as const,
            label: "Loop",
            icon: Timer,
            description: "Iterate over an expression"
        },
        {
            type: "if" as const,
            label: "If",
            icon: GitBranch,
            description: "Branch on a truthy expression"
        },
        {
            type: "director" as const,
            label: "Director",
            icon: GitBranch,
            description: "Set the display"
        },
        {
            type: "random" as const,
            label: "Random",
            icon: Timer,
            description: "Randomly choose a branch"
        },
        {
            type: "script" as const,
            label: "Script",
            icon: Braces,
            description: "Inline script code"
        }
    ];

    return (
        <div
            ref={menuRef}
            className="fixed z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-2 min-w-48"
            style={{ left: x, top: y }}
        >
            <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Create Workflow Node</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Choose a node type to add to the workflow</p>
            </div>
            
            <div className="py-1">
                {nodeTypes.map((nodeType) => {
                    const Icon = nodeType.icon;
                    return (
                        <button
                            key={nodeType.type}
                            onClick={() => {
                                // If targetNodeId is present, insert between source and target
                                if (targetNodeId) {
                                    // For switch or race nodes, orphan the target and create from source
                                    if (nodeType.type === "switch" || nodeType.type === "race") {
                                        editor.createWorkflowNode(nodeType.type, targetNodeId, initiatorId, sourceNodeId);
                                    } else {
                                        // For call nodes, insert between source and target
                                        editor.createWorkflowNode(nodeType.type, undefined, initiatorId, undefined, { 
                                            sourceId: sourceNodeId, 
                                            targetId: targetNodeId 
                                        });
                                    }
                                } else {
                                    // Regular creation from source node
                                    editor.createWorkflowNode(nodeType.type, undefined, initiatorId, sourceNodeId);
                                }
                                onClose();
                            }}
                            className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 text-sm"
                        >
                            <Icon className="w-4 h-4 text-gray-500" />
                            <div>
                                <div className="font-medium text-gray-900 dark:text-gray-100">{nodeType.label}</div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">{nodeType.description}</div>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
