"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2, Plus, X, ExternalLink } from "lucide-react";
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
import NodeNameEditor from "~/app/components/editor/nodenameeditor";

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

    const addFunction = () => {
        editor.createCaseNode(node.nodeId, "raceCase", { functionUuid: "" });
    };

    const removeFunction = (caseNodeId: string) => {
        editor.removeCaseNode(caseNodeId, node.nodeId);
    };

    const updateFunction = (caseNodeId: string, value: string) => {
        const caseNode = state.nodes[caseNodeId];
        if (!caseNode) return;
        
        editor.updateNode<"raceCase">(caseNodeId, {
            node: {
                functionUuid: value
            }
        });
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
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-orange-500/20 text-orange-700 dark:text-orange-300">Race</span>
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
                                    defaultValue={node.node.context?.name ?? "Result"}
                                    onBlur={(e) => editor.updateNode<"race">(node.nodeId, {
                                        node: {
                                            context: {
                                                name: e.target.value,
                                                type: node.node.context?.type ?? "any"
                                            }
                                        }
                                    })}
                                    placeholder="Result"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-600 mb-1 block">Context Type</label>
                                <Input
                                    defaultValue={node.node.context?.type ?? "any"}
                                    onBlur={(e) => editor.updateNode<"race">(node.nodeId, {
                                        node: {
                                            context: {
                                                name: node.node.context?.name ?? "Result",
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
                        <div className="flex flex-col gap-3">
                            {caseNodes.map((caseNode) => (
                                <div key={caseNode.nodeId} className="flex flex-row items-center gap-2">
                                    <div className="flex-1">
                                        <Select
                                            value={caseNode.node.functionUuid}
                                            onValueChange={(value) => updateFunction(caseNode.nodeId, value)}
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
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => editor.openNode(caseNode.node.functionUuid)}
                                        className="hover:bg-blue-500/10"
                                    >
                                        <ExternalLink className="w-4 h-4 text-blue-500" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => removeFunction(caseNode.nodeId)}
                                        className="hover:bg-red-500/10 text-red-500"
                                    >
                                        <X className="w-4 h-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
