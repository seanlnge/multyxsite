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

export default function RaceModal({ node }: { node: WorkspaceNode<"race"> }) {
    const { state, editor } = useEditor();
    
    // Get all function nodes for selection
    const functionNodes = useMemo(() => {
        return Object.values(state.nodes).filter(n => n.nodeType === "function");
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
        <div className="flex flex-col gap-3 p-3 w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <div className="flex flex-col gap-1">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Editing Race Node</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">First completed function wins</div>
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Context name</label>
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
                    className="h-8"
                />
                <label className="text-xs text-slate-500 dark:text-slate-400">Context type</label>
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
                    className="h-8"
                />
            </div>

            <div className="flex items-center justify-between">
                <div className="text-xs text-slate-500 dark:text-slate-400">Functions</div>
                <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={addFunction}>
                    <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
            </div>

            {caseNodes.length === 0 ? (
                <div className="text-xs text-slate-500 dark:text-slate-400">No functions yet.</div>
            ) : (
                <div className="flex flex-col gap-2">
                    {caseNodes.map((caseNode) => (
                        <div key={caseNode.nodeId} className="flex items-center gap-2 border border-slate-200 dark:border-slate-800 rounded-sm p-2">
                            <Select
                                value={caseNode.node.functionUuid}
                                onValueChange={(value) => updateFunction(caseNode.nodeId, value)}
                            >
                                <SelectTrigger className="h-8">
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
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-red-500/10 text-red-500"
                                onClick={() => removeFunction(caseNode.nodeId)}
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
