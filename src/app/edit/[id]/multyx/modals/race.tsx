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

export default function RaceModal({ node }: { node: WorkspaceNode<"race"> }) {
    const { state, editor } = useEditor();
    
    // Get all function nodes for selection
    const functionNodes = useMemo(() => {
        return Object.values(state.nodes).filter(n => n.nodeType === "function");
    }, [state.nodes]);
    
    // Get all workflow nodes for action selection
    const workflowNodes = useMemo(() => {
        return Object.values(state.nodes).filter(n => 
            ["trigger", "call", "switch", "race", "raceCase", "switchCase"].includes(n.nodeType)
        );
    }, [state.nodes]);

    // Get case nodes for this race
    const caseNodes = useMemo(() => {
        return node.node.cases.map(caseId => state.nodes[caseId]).filter(Boolean) as WorkspaceNode<"raceCase">[];
    }, [node.node.cases, state.nodes]);
    const defaultCaseNode = caseNodes.find(caseNode => caseNode.node.isDefault);

    const addFunction = () => {
        editor.createCaseNode(node.nodeId, "raceCase", { functionUuid: "" });
    };

    const removeFunction = (caseNodeId: string) => {
        editor.removeCaseNode(caseNodeId, node.nodeId);
    };

    const updateFunction = (caseNodeId: string, field: "functionUuid" | "then", value: string) => {
        const caseNode = state.nodes[caseNodeId];
        if (!caseNode) return;
        
        if(field === "functionUuid") {
            editor.updateNode(caseNodeId, {
                node: {
                    ...caseNode.node,
                    functionUuid: value
                }
            } as Partial<WorkspaceNode<"raceCase">>);
        } else {
            editor.updateNode(caseNodeId, {
                node: {
                    [field]: value
                }
            } as Partial<WorkspaceNode<"raceCase">>);
        }
    };

    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <div className="flex flex-row gap-2 items-center">
                    <span className="text-2xl font-semibold">Race</span>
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
                    A race node calls multiple functions and continues with the action of whichever function finishes first.
                </div>

                <div className="flex flex-col gap-4">
                    <div>
                        <h3 className="text-lg font-semibold mb-3">Context Block</h3>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs text-gray-600 mb-1 block">Context Name</label>
                                <Input
                                    value={node.node.context.name}
                                    onChange={(e) => editor.updateNode(node.nodeId, {
                                        node: {
                                            ...node.node,
                                            context: {
                                                name: e.target.value,
                                                type: node.node.context.type
                                            }
                                        }
                                    })}
                                    placeholder="Result"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-600 mb-1 block">Context Type</label>
                                <Input
                                    value={node.node.context.type}
                                    onChange={(e) => editor.updateNode(node.nodeId, {
                                        node: {
                                            ...node.node,
                                            context: {
                                                name: node.node.context.name,
                                                type: e.target.value
                                            }
                                        }
                                    })}
                                    placeholder="any"
                                />
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                            Data returned by the winning function (time in milliseconds)
                        </p>
                    </div>

                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">Functions & Actions</h3>
                        <Button onClick={addFunction} size="sm">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Function
                        </Button>
                    </div>

                    {caseNodes.length === 0 ? (
                        <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
                            <p className="text-gray-500 text-sm">No functions added yet</p>
                            <p className="text-xs text-gray-400 mt-1">
                                Add functions to create a race condition
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {caseNodes.filter(c => !c.node.isDefault).map((caseNode, index) => (
                                <div key={caseNode.nodeId} className="p-3 border rounded-lg bg-gray-50 dark:bg-gray-800">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-sm font-medium">Function {index + 1}</span>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeFunction(caseNode.nodeId)}
                                            className="hover:bg-red-500/10 text-red-500"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <div className="flex flex-row items-center justify-center">
                                                <label className="text-xs text-gray-600 mb-1 block">Function</label>
                                                <Pencil className="w-4 h-4 cursor-pointer hover:underline" onClick={() => editor.openNode(caseNode.node.functionUuid)} />
                                            </div>
                                            <Select
                                                value={caseNode.node.functionUuid}
                                                onValueChange={(value) => updateFunction(caseNode.nodeId, "functionUuid", value)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select function" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {functionNodes.map((funcNode) => (
                                                        <SelectItem key={funcNode.nodeId} value={funcNode.nodeId}>
                                                            {funcNode.nodeName}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        
                                        <div>
                                            <label className="text-xs text-gray-600 mb-1 block">Action</label>
                                            <Select
                                                value={caseNode.node.then || ""}
                                                onValueChange={(value) => updateFunction(caseNode.nodeId, "then", value)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select action" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {workflowNodes.map((workflowNode) => (
                                                        <SelectItem key={workflowNode.nodeId} value={workflowNode.nodeId}>
                                                            {workflowNode.nodeType.charAt(0).toUpperCase() + workflowNode.nodeType.slice(1)}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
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
