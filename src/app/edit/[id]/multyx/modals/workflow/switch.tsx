"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2, Plus, X } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import { Input } from "~/app/components/ui/input";
import { useState, useMemo } from "react";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { getPreviousContextBlocks, getInitiatorForNode } from "../../graphview/workflow/workflowUtils";
import { NODE_INFO } from "../../nodes/nodeInfo";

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

    return (
        <div className="flex flex-col gap-3 p-3 w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <div className="flex items-start justify-between">
                <div className="flex flex-col gap-1">
                    <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Editing Switch Node</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{NODE_INFO.switch.shortDescription}</div>
                </div>
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Switch expression</label>
                <SingleLineCodeEditor
                    value={node.node.expression || ""}
                    language="ts"
                    onChange={updateExpression}
                    allowedNodeIds={Object.keys(state.nodes)}
                    nodesMap={state.nodes}
                    contextBlocks={contextBlocks}
                />
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Add case</label>
                <div className="flex gap-2">
                    <Input
                        className="h-8"
                        placeholder="Case value"
                        value={newCaseValue}
                        onChange={(e) => setNewCaseValue(e.target.value)}
                    />
                    <Button size="sm" onClick={addCase} disabled={!newCaseValue.trim()}>
                        <Plus className="w-4 h-4 mr-1" /> Add
                    </Button>
                </div>
            </div>

            <div className="grid gap-2">
                {caseNodes.filter(c => !c.node.isDefault).map((caseNode) => (
                    <div key={caseNode.nodeId} className="p-2 border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-800">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-600 dark:text-slate-300">Case</span>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-500 hover:bg-red-500/10"
                                onClick={() => removeCase(caseNode.nodeId)}
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        </div>
                        <Input
                            className="h-8 mt-2"
                            value={caseNode.node.caseValue ?? ""}
                            onChange={(e) => updateCaseValue(caseNode.nodeId, e.target.value)}
                            placeholder="Case value"
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}