"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2, Plus, X } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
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
import { useState, useMemo } from "react";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { isWorkflowNodeType } from "../../utils";
import { getPreviousContextBlocks, getInitiatorForNode } from "../../graphview/workflow/workflowUtils";

export default function SwitchModal({ node }: { node: WorkspaceNode<"switch"> }) {
    const { editor, state } = useEditor();
    const [newCaseValue, setNewCaseValue] = useState<string>("");

    // Get previous context blocks for expression type hints
    const contextBlocks = useMemo(() => {
        const initiatorId = getInitiatorForNode(node.nodeId, state.nodes);
        if (!initiatorId) return [];
        return getPreviousContextBlocks(node.nodeId, state.nodes, initiatorId);
    }, [node.nodeId, state.nodes]);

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

    const updateCaseValue = (caseNodeId: string, caseValue: string) => {
        const caseNode = state.nodes[caseNodeId];
        if (!caseNode) return;
        
        editor.updateNode<"switchCase">(caseNodeId, { node: { caseValue } });
    };

    const updateExpression = (expression: string) => {
        editor.updateNode<"switch">(node.nodeId, { node: { expression } });
    };

    const availableWorkflowNodes = Object.values(state.nodes).filter(n => isWorkflowNodeType(n.nodeType));

    return (
        <div className="flex flex-col h-full w-full gap-4 p-4">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <NodeNameEditor 
                        nodeId={node.nodeId} 
                        nodeName={node.nodeName ?? ""} 
                    >
                        <span className="text-2xl font-semibold">
                            {node.nodeName}
                        </span>
                    </NodeNameEditor>
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">Switch</span>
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
                    <label className="text-sm font-medium">Switch Expression</label>
                    <SingleLineCodeEditor
                        value={node.node.expression || ""}
                        language="ts"
                        onChange={updateExpression}
                        allowedNodeIds={Object.keys(state.nodes)}
                        nodesMap={state.nodes}
                        contextBlocks={contextBlocks}
                    />
                    <p className="text-xs text-gray-500">
                        Enter a TypeScript expression evaluated for matching cases (e.g., Client.self.role, Team.self.id).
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
                    {defaultCaseNode && <div className="flex flex-col gap-2">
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
                    </div>}
                </div>
            </div>
        </div>
    );
}