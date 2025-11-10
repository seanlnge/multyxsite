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
import { isWorkflowNodeType } from "../../utils";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";

export default function RandomModal({ node }: { node: WorkspaceNode<"random"> }) {
    const { state, editor } = useEditor();
    
    // Get all workflow nodes for action selection
    const workflowNodes = useMemo(() => {
        return Object.values(state.nodes).filter(n => isWorkflowNodeType(n.nodeType));
    }, [state.nodes]);

    // Cases are direct workflow node IDs; weights align by index
    const caseEntries = useMemo(() => {
        const weights = node.node.weight || [];
        const cases = node.node.cases || [];
        const max = Math.max(weights.length, cases.length);
        return Array.from({ length: max }, (_, i) => ({
            weight: weights[i] ?? 1,
            targetId: cases[i] ?? "",
        }));
    }, [node.node.weight, node.node.cases]);

    function addCase() {
        const newWeights = [...(node.node.weight || []), 1];
        const newCases = [...(node.node.cases || []), ""];
        editor.updateNode<"random">(node.nodeId, { node: { weight: newWeights, cases: newCases } });
    }
    function removeCase(index: number) {
        const newWeights = [...(node.node.weight || [])];
        const newCases = [...(node.node.cases || [])];
        newWeights.splice(index, 1);
        newCases.splice(index, 1);
        editor.updateNode<"random">(node.nodeId, { node: { weight: newWeights, cases: newCases } });
    }
    function updateWeight(index: number, weight: number) {
        const newWeights = [...(node.node.weight || [])];
        newWeights[index] = isFinite(weight) ? weight : 1;
        editor.updateNode<"random">(node.nodeId, { node: { weight: newWeights } });
    }
    function updateTarget(index: number, targetId: string) {
        const newCases = [...(node.node.cases || [])];
        newCases[index] = targetId;
        editor.updateNode<"random">(node.nodeId, { node: { cases: newCases } });
    }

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
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-teal-500/20 text-teal-700 dark:text-teal-300">Random</span>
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
                <div className="text-sm text-gray-600">Randomly chooses exactly one target path according to weights.</div>

                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">Actions</h3>
                        <Button onClick={addCase} size="sm">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Case
                        </Button>
                    </div>

                    {caseEntries.length === 0 ? (
                        <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
                            <p className="text-gray-500 text-sm">No actions added yet</p>
                            <p className="text-xs text-gray-400 mt-1">
                                Add actions to create a randomized path
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {caseEntries.map((entry, index) => (
                                <div key={index} className="p-3 border rounded-lg bg-gray-50 dark:bg-gray-800">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-sm font-medium">Case {index + 1}</span>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeCase(index)}
                                            className="hover:bg-red-500/10 text-red-500"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2 items-center">
                                        <div className="text-xs text-gray-500">Weight</div>
                                        <Input
                                            type="number"
                                            value={entry.weight}
                                            onChange={(e) => updateWeight(index, parseFloat(e.target.value))}
                                        />
                                        <div />
                                        <div className="text-xs text-gray-500 col-span-1">Target</div>
                                        <Select value={entry.targetId} onValueChange={(v) => updateTarget(index, v)}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select a node" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {workflowNodes.map((n) => (
                                                    <SelectItem key={n.nodeId} value={n.nodeId}>{n.nodeName} ({n.nodeType})</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <div />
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