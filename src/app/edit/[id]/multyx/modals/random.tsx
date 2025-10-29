"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2, Plus, X, Pencil } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useState, useMemo } from "react";
import { Input } from "~/app/components/ui/input";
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
import Link from "next/link";
import { isWorkflowNode } from "../utils";

export default function RaceModal({ node }: { node: WorkspaceNode<"random"> }) {
    const { state, editor } = useEditor();
    
    // Get all workflow nodes for action selection
    const workflowNodes = useMemo(() => {
        return Object.values(state.nodes).filter(n => isWorkflowNode);
    }, [state.nodes]);

    // Get case nodes for this race
    const caseNodes = useMemo(() => {
        return node.node.cases.map(caseId => state.nodes[caseId]).filter(Boolean) as WorkspaceNode[];
    }, [node.node.cases, state.nodes]);

    function addCase() {}
    function removeCase(index: number) {}

    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <div className="flex flex-row gap-2 items-center">
                    <span className="text-2xl font-semibold">Random</span>
                    <span className="text-gray-500 font-medium">Workflow Node</span>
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
                                Are you sure you want to delete this race node? This action cannot be undone.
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
                    A random node calls a rnadomly chosen action path to take, and does not run the other paths.
                </div>

                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">Actions</h3>
                        <Button onClick={addCase} size="sm">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Case
                        </Button>
                    </div>

                    {caseNodes.length === 0 ? (
                        <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
                            <p className="text-gray-500 text-sm">No actions added yet</p>
                            <p className="text-xs text-gray-400 mt-1">
                                Add actions to create a randomized path
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {caseNodes.map((caseNode, index) => (
                                <div key={caseNode.nodeId} className="p-3 border rounded-lg bg-gray-50 dark:bg-gray-800">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-sm font-medium">Action {index + 1}</span>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeCase(index)}
                                            className="hover:bg-red-500/10 text-red-500"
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