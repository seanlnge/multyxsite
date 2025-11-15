"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2, Plus, GripVertical } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useState, useMemo } from "react";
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
import { isWorkflowNodeType } from "../../utils";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";

export default function SequentialModal({ node }: { node: WorkspaceNode<"sequential"> }) {
    const { state, editor } = useEditor();
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    
    // Get all workflow nodes for selection
    const workflowNodes = useMemo(() => {
        return Object.values(state.nodes).filter(n => isWorkflowNodeType(n.nodeType));
    }, [state.nodes]);

    // Get the then array
    const nodeIds = node.node.then || [];

    const addNode = () => {
        const newNodeIds = [...nodeIds, ""];
        editor.updateNode<"sequential">(node.nodeId, { node: { then: newNodeIds } });
    };

    const removeNode = (index: number) => {
        const newNodeIds = [...nodeIds];
        newNodeIds.splice(index, 1);
        editor.updateNode<"sequential">(node.nodeId, { node: { then: newNodeIds } });
    };

    const updateNode = (index: number, nodeId: string) => {
        const newNodeIds = [...nodeIds];
        newNodeIds[index] = nodeId;
        editor.updateNode<"sequential">(node.nodeId, { node: { then: newNodeIds } });
    };

    const handleDragStart = (index: number) => {
        setDraggedIndex(index);
    };

    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedIndex === null) return;
        
        if (draggedIndex !== index) {
            const newNodeIds = [...nodeIds];
            const [removed] = newNodeIds.splice(draggedIndex, 1);
            newNodeIds.splice(index, 0, removed ?? "");
            
            editor.updateNode<"sequential">(node.nodeId, { node: { then: newNodeIds } });
            setDraggedIndex(index);
        }
    };

    const handleDragEnd = () => {
        setDraggedIndex(null);
    };

    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <div className="flex flex-row gap-2 items-center">
                    <NodeNameEditor 
                        nodeId={node.nodeId} 
                        nodeName={node.nodeName ?? ""} 
                    >
                        <span className="text-2xl font-semibold">
                            {node.nodeName}
                        </span>
                    </NodeNameEditor>
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-purple-500/20 text-purple-700 dark:text-purple-300">Sequential</span>
                </div>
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
                                Are you sure you want to delete this sequential node? This action cannot be undone.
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

            <div className="flex flex-col gap-4">
                <div className="text-sm text-gray-600">
                    Execute multiple workflow nodes in a specific order. Drag and drop to reorder the execution sequence.
                </div>

                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">Sequential Steps</h3>
                        <Button onClick={addNode} size="sm">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Step
                        </Button>
                    </div>

                    {nodeIds.length === 0 ? (
                        <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
                            <p className="text-gray-500 text-sm">No steps added yet</p>
                            <p className="text-xs text-gray-400 mt-1">
                                Add steps to create a sequential workflow
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {nodeIds.map((nodeId, index) => (
                                <div
                                    key={index}
                                    draggable
                                    onDragStart={() => handleDragStart(index)}
                                    onDragOver={(e) => handleDragOver(e, index)}
                                    onDragEnd={handleDragEnd}
                                    className={`p-3 border rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center gap-3 cursor-move hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                                        draggedIndex === index ? 'opacity-50' : ''
                                    }`}
                                >
                                    <GripVertical className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                    <div className="flex items-center justify-between flex-1">
                                        <div className="flex items-center gap-3 flex-1">
                                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-16">
                                                Step {index + 1}
                                            </span>
                                            <Select 
                                                value={nodeId} 
                                                onValueChange={(v) => updateNode(index, v)}
                                            >
                                                <SelectTrigger className="flex-1">
                                                    <SelectValue placeholder="Select a node" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {workflowNodes.map((n) => (
                                                        <SelectItem key={n.nodeId} value={n.nodeId}>
                                                            {n.nodeName} ({n.nodeType})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => removeNode(index)}
                                            className="ml-2 hover:bg-red-500/10 text-red-500 flex-shrink-0"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

