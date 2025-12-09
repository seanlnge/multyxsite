"use client";

import { Button } from "~/app/components/ui/button";
import { Plus, X } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useMemo } from "react";
import { Input } from "~/app/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "~/app/components/ui/select";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import { isWorkflowNodeType } from "../../utils";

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
        <div className="flex flex-col gap-3 p-3 w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <div className="flex flex-col gap-1">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Editing Random Node</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Pick exactly one target using weights</div>
            </div>

            <div className="flex items-center justify-between">
                <div className="text-xs text-slate-500 dark:text-slate-400">Cases</div>
                <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={addCase}>
                    <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
            </div>

            {caseEntries.length === 0 ? (
                <div className="text-xs text-slate-500 dark:text-slate-400">No cases yet.</div>
            ) : (
                <div className="flex flex-col gap-2">
                    {caseEntries.map((entry, index) => (
                        <div key={index} className="grid grid-cols-[auto,1fr,auto] gap-2 items-center border border-slate-200 dark:border-slate-800 rounded-sm p-2">
                            <div className="text-xs text-slate-500 dark:text-slate-400">Case {index + 1}</div>
                            <div className="flex flex-col gap-2">
                                <Input
                                    type="number"
                                    value={entry.weight}
                                    onChange={(e) => updateWeight(index, parseFloat(e.target.value))}
                                    className="h-8"
                                    aria-label={`Weight ${index + 1}`}
                                />
                                <Select value={entry.targetId} onValueChange={(v) => updateTarget(index, v)}>
                                    <SelectTrigger className="h-8">
                                        <SelectValue placeholder="Select a node" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {workflowNodes.map((n) => (
                                            <SelectItem key={n.nodeId} value={n.nodeId}>{n.nodeName} ({n.nodeType})</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-red-500/10 text-red-500"
                                onClick={() => removeCase(index)}
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}