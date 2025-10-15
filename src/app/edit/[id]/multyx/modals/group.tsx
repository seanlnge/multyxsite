"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2, Plus, Minus, Users } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useState, useEffect, useMemo } from "react";
import { Input } from "~/app/components/ui/input";
import { Textarea } from "~/app/components/ui/textarea";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "~/app/components/ui/alert-dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "~/app/components/ui/select";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import { Badge } from "~/app/components/ui/badge";

export default function GroupModal({ node }: { node: WorkspaceNode<"group"> }) {
    const { editor, state } = useEditor();
    
    // Local state for editing group properties
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [selectedNodeToAdd, setSelectedNodeToAdd] = useState("");
    
    // Initialize state from node
    useEffect(() => {
        setTitle(node.node.title || node.nodeName);
        setDescription(node.node.description || "");
    }, [node.node.title, node.node.description, node.nodeName]);

    // Update title in editor and local state
    const updateTitle = (newTitle: string) => {
        setTitle(newTitle);
        editor.updateGroupTitle(node.nodeId, newTitle);
    };

    // Update description in editor and local state
    const updateDescription = (newDescription: string) => {
        setDescription(newDescription);
        editor.updateGroupDescription(node.nodeId, newDescription || undefined);
    };

    // Get all nodes that are NOT in this group
    const availableNodes = useMemo(() => {
        return Object.values(state.nodes).filter(n => 
            n.nodeId !== node.nodeId && // Don't include the group itself
            !node.node.references.includes(n.nodeId) // Don't include nodes already in the group
        );
    }, [state.nodes, node.nodeId, node.node.references]);

    // Get nodes that are currently in this group
    const groupNodes = useMemo(() => {
        return node.node.references
            .map(refId => state.nodes[refId])
            .filter(Boolean) as WorkspaceNode[];
    }, [node.node.references, state.nodes]);

    // Add node to group
    const addNodeToGroup = (nodeId?: string) => {
        const targetNodeId = nodeId || selectedNodeToAdd;
        if (targetNodeId) {
            editor.addNodeToGroup(node.nodeId, targetNodeId);
            setSelectedNodeToAdd("");
        }
    };

    // Remove node from group
    const removeNodeFromGroup = (nodeIdToRemove: string) => {
        editor.removeNodeFromGroup(node.nodeId, nodeIdToRemove);
    };

    return (
        <div>
            <div className="flex flex-row gap-2 p-4 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <NodeNameEditor 
                        nodeId={node.nodeId} 
                        nodeName={node.nodeName} 
                    >
                        <span className="text-2xl font-semibold">
                            {node.nodeName}
                        </span>
                    </NodeNameEditor>
                    <span className="text-gray-500 font-medium capitalize">Group</span>
                </h1>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="hover:bg-red-500/10">
                            <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete Node</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to delete &quot;{node.nodeName}&quot;? This action cannot be undone.
                                {groupNodes.length > 0 && (
                                    <span className="block mt-2 text-orange-600">
                                        Note: This will remove the group but keep all {groupNodes.length} nodes inside it.
                                    </span>
                                )}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                                onClick={() => editor.delete(node.nodeId)}
                                className="bg-red-500 hover:bg-red-600"
                            >
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>

            <div className="flex flex-col gap-4 p-2">

                {/* Group Description */}
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Description (Optional)</label>
                    <Textarea
                        value={description}
                        onChange={(e) => updateDescription(e.target.value)}
                        placeholder="Describe what this group contains or its purpose..."
                        rows={3}
                    />
                    <p className="text-xs text-gray-500">
                        A description helps explain the group's purpose and contents for better organization.
                    </p>
                </div>

                {/* Add Nodes Section */}
                {availableNodes.length > 0 && (
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">Available Nodes</label>
                        <div className="space-y-1 max-h-40 overflow-y-auto">
                            {availableNodes.map(n => (
                                <div 
                                    key={n.nodeId} 
                                    className="flex items-center justify-between p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded cursor-pointer border border-gray-200 dark:border-gray-700"
                                    onClick={() => addNodeToGroup(n.nodeId)}
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="capitalize text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                                            {n.nodeType}
                                        </span>
                                        <span className="text-sm">{n.nodeName}</span>
                                    </div>
                                    <Button 
                                        size="sm"
                                        className="px-2 py-1 h-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <Plus className="w-3 h-3" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-gray-500">
                            Click on any node to add it to this group.
                        </p>
                    </div>
                )}

                {/* Current Group Contents */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        <label className="text-sm font-medium">
                            Group Contents ({groupNodes.length} nodes)
                        </label>
                    </div>
                    
                    {groupNodes.length === 0 ? (
                        <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
                            <p className="text-gray-500 text-sm">No nodes in this group yet</p>
                            <p className="text-xs text-gray-400 mt-1">
                                Add nodes above to organize related functionality
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {groupNodes.map(groupNode => (
                                <div 
                                    key={groupNode.nodeId}
                                    className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded cursor-pointer border border-gray-200 dark:border-gray-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                                    onClick={() => removeNodeFromGroup(groupNode.nodeId)}
                                >
                                    <div className="flex items-center gap-2">
                                        <Badge 
                                            variant="secondary" 
                                            className="capitalize text-xs"
                                        >
                                            {groupNode.nodeType}
                                        </Badge>
                                        <span className="font-medium">{groupNode.nodeName}</span>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/10 text-red-500 hover:text-red-600"
                                    >
                                        <Minus className="w-3 h-3" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Group Stats */}
                <div className="p-4 bg-purple-50 dark:bg-purple-950/20 rounded-lg border border-purple-200 dark:border-purple-800">
                    <h4 className="text-sm font-semibold text-purple-800 dark:text-purple-200 mb-2">
                        Group Statistics
                    </h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="text-purple-600 dark:text-purple-400">Total Nodes:</span>
                            <span className="ml-2 font-semibold">{groupNodes.length}</span>
                        </div>
                        <div>
                            <span className="text-purple-600 dark:text-purple-400">Available Nodes:</span>
                            <span className="ml-2 font-semibold">{availableNodes.length}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
