"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "~/app/components/ui/button";
import { Plus, Braces, Timer, GitBranch } from "lucide-react";
import { useEditor } from "../../../reducer/provider";

interface CreateMenuProps {
    x: number;
    y: number;
    sourceNodeId: string;
    onClose: () => void;
    onNodeCreated: (nodeId: string) => void;
}

export function CreateMenu({ x, y, sourceNodeId, onClose, onNodeCreated }: CreateMenuProps) {
    const { state, editor } = useEditor();
    const [isOpen, setIsOpen] = useState(false);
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

    const createNode = async (nodeType: "call" | "race" | "switch") => {
        try {
            // Generate default name
            const defaultName = `New ${nodeType.charAt(0).toUpperCase() + nodeType.slice(1)}`;
            
            // Create the new node
            editor.createNode(nodeType, defaultName);
            
            // Wait for state update
            setTimeout(() => {
                const nodes = Object.values(state.nodes);
                const newNode = nodes[nodes.length - 1];
                
                if (newNode) {
                    // Connect to source node
                    editor.updateNodeConnection(sourceNodeId, newNode.nodeId);
                    
                    // Add to workflow if source is initiator
                    const sourceNode = state.nodes[sourceNodeId];
                    if (sourceNode && (sourceNode.nodeType === "trigger" || sourceNode.nodeType === "receiver")) {
                        editor.addNodeToWorkflow(sourceNodeId, newNode.nodeId);
                    }
                    
                    // Open the node modal
                    editor.openNode(newNode.nodeId);
                }
                
                onClose();
            }, 100);
        } catch (error) {
            console.error('Failed to create node:', error);
        }
    };

    const nodeTypes = [
        {
            type: "call" as const,
            label: "Call",
            icon: Braces,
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
                            onClick={() => createNode(nodeType.type)}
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
