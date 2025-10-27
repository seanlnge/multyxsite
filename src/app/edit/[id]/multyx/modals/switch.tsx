"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2, Plus, X } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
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
import { useState } from "react";

export default function SwitchModal({ node }: { node: WorkspaceNode<"switch"> }) {
    const { editor, state } = useEditor();
    const [newCaseValue, setNewCaseValue] = useState<string>("");

    // Get case nodes for this switch
    const caseNodes = node.node.cases.map(caseId => state.nodes[caseId]).filter(Boolean) as WorkspaceNode<"switchCase">[];
    const defaultCaseNode = caseNodes.find(caseNode => caseNode.node.isDefault);

    const addCase = () => {
        if (newCaseValue.trim()) {
            editor.createCaseNode(node.nodeId, "switchCase", { 
                caseValue: newCaseValue.trim(),
                isDefault: false 
            });
            setNewCaseValue("");
        }
    };

    const removeCase = (caseNodeId: string) => {
        editor.removeCaseNode(caseNodeId, node.nodeId);
    };

    const updateCaseAction = (caseNodeId: string, actionUuid: string) => {
        const caseNode = state.nodes[caseNodeId];
        if (!caseNode) return;
        
        editor.updateNode(caseNodeId, {
            node: {
                then: actionUuid
            }
        } as Partial<WorkspaceNode<"switchCase">>);
    };

    const updateCaseValue = (caseNodeId: string, caseValue: string) => {
        const caseNode = state.nodes[caseNodeId];
        if (!caseNode) return;
        
        editor.updateNode(caseNodeId, {
            node: {
                caseValue
            }
        } as Partial<WorkspaceNode<"switchCase">>);
    };

    const updateSource = (source: string) => {
        editor.updateNode(node.nodeId, {
            ...node,
            node: {
                ...node.node,
                source
            }
        });
    };

    const availableFunctionsAndStates = Object.values(state.nodes).filter(n => n.nodeType === "function" || n.nodeType === "state");
    const availableWorkflowNodes = Object.values(state.nodes).filter(n => ["trigger", "call", "switch", "race", "raceCase", "switchCase"].includes(n.nodeType));

    return (
        <div className="flex flex-col h-full w-full gap-4 p-4">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <span className="text-2xl font-semibold">Switch</span>
                    <span className="text-gray-500 font-medium">Workflow Node</span>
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
                                Are you sure you want to delete this Switch node? This action cannot be undone.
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
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Switch Source</label>
                    <Select value={node.node.source} onValueChange={updateSource}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select a state or function" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="multyx">Multyx (Global)</SelectItem>
                            {availableFunctionsAndStates.map(sourceNode => (
                                <SelectItem key={sourceNode.nodeId} value={sourceNode.nodeId}>
                                    {sourceNode.nodeName} ({sourceNode.nodeType})
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500">
                        Select a state node or function whose return value will be used for the switch cases.
                    </p>
                </div>

                <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Cases</label>
                    <div className="flex gap-2">
                        <Input
                            placeholder="Case value (e.g., 'success', '1', 'true')"
                            value={newCaseValue}
                            onChange={(e) => setNewCaseValue(e.target.value)}
                        />
                        <Button onClick={addCase} disabled={!newCaseValue}>
                            <Plus className="w-4 h-4 mr-2" /> Add Case
                        </Button>
                    </div>
                    <p className="text-xs text-gray-500">
                        Define cases to match against the switch source's value.
                    </p>
                </div>

                {caseNodes.filter(c => !c.node.isDefault).length === 0 ? (
                    <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
                        <p className="text-gray-500 text-sm">
                            Add cases for this switch node
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {caseNodes.filter(c => !c.node.isDefault).map((caseNode) => (
                            <div key={caseNode.nodeId} className="p-3 border rounded-lg bg-gray-50 dark:bg-gray-800">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-sm font-medium">Case: {caseNode.node.caseValue}</span>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-red-500 hover:bg-red-500/10"
                                        onClick={() => removeCase(caseNode.nodeId)}
                                    >
                                        <X className="w-4 h-4" />
                                    </Button>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <label className="text-xs font-medium text-gray-600 dark:text-gray-400">Case Value</label>
                                    <Input
                                        value={caseNode.node.caseValue || ""}
                                        onChange={(e) => updateCaseValue(caseNode.nodeId, e.target.value)}
                                        placeholder="Case value"
                                    />
                                    <label className="text-xs font-medium text-gray-600 dark:text-gray-400">Action (Next Step)</label>
                                    <Select 
                                        value={caseNode.node.then || ""}
                                        onValueChange={(value) => updateCaseAction(caseNode.nodeId, value)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select an action" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {availableWorkflowNodes.map((workflowNode) => (
                                                <SelectItem key={workflowNode.nodeId} value={workflowNode.nodeId}>
                                                    {workflowNode.nodeType.charAt(0).toUpperCase() + workflowNode.nodeType.slice(1)}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="flex flex-col gap-2 p-3 border rounded-lg bg-gray-50 dark:bg-gray-800">
                    <label className="text-sm font-medium">Default Case</label>
                    <p className="text-xs text-gray-500 mb-2">
                        The workflow will proceed here if no cases match. If undefined, the workflow finishes.
                    </p>
                    {defaultCaseNode ? (
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">Default Case</span>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-red-500 hover:bg-red-500/10"
                                    onClick={() => removeCase(defaultCaseNode.nodeId)}
                                >
                                    <X className="w-4 h-4" />
                                </Button>
                            </div>
                            <Select 
                                value={defaultCaseNode.node.then || ""}
                                onValueChange={(value) => updateCaseAction(defaultCaseNode.nodeId, value)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select an action" />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableWorkflowNodes.map((workflowNode) => (
                                        <SelectItem key={workflowNode.nodeId} value={workflowNode.nodeId}>
                                            {workflowNode.nodeType.charAt(0).toUpperCase() + workflowNode.nodeType.slice(1)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    ) : (
                        <Button 
                            onClick={() => editor.createCaseNode(node.nodeId, "switchCase", { isDefault: true })}
                            variant="outline"
                            size="sm"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Default Case
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}