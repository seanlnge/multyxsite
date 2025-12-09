"use client";

import { useMemo } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import type { WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { getPreviousContextBlocks, getInitiatorForNode } from "../../graphview/workflow/workflowUtils";

export default function DirectorModal({ node }: { node: WorkspaceNode<"director"> }) {
    const { editor, state } = useEditor();

    const displayNodes = Object.values(state.nodes).filter(n => n.nodeType === "display");

    // Get previous context blocks for expression type hints
    const contextBlocks = useMemo(() => {
        const initiatorId = getInitiatorForNode(node.nodeId, state.nodes);
        if (!initiatorId) return [];
        return getPreviousContextBlocks(node.nodeId, state.nodes, initiatorId);
    }, [node.nodeId, state.nodes]);

    const updateDisplay = (displayId: string) => {
        editor.updateNode<"director">(node.nodeId, { node: { displayId } });
    };

    const updateSendExpression = (sendExpression: string) => {
        editor.updateNode<"director">(node.nodeId, { node: { sendExpression } });
    };

    return (
        <div className="flex flex-col gap-3 p-3 w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <div className="flex flex-col gap-1">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Editing Director Node</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Choose a display and recipients</div>
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Display</label>
                <Select value={node.node.displayId || ""} onValueChange={updateDisplay}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select a display" />
                    </SelectTrigger>
                    <SelectContent>
                        {displayNodes.map(d => (
                            <SelectItem key={d.nodeId} value={d.nodeId}>{d.nodeName}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="grid gap-2" id="client-director-input">
                <label className="text-xs text-slate-500 dark:text-slate-400">Send to (expression)</label>
                <SingleLineCodeEditor
                    value={node.node.sendExpression ?? ""}
                    language="ts"
                    onChange={updateSendExpression}
                    allowedNodeIds={Object.keys(state.nodes)}
                    nodesMap={state.nodes}
                    contextBlocks={contextBlocks}
                    expressionType="Client | Client[]"
                />
            </div>
        </div>
    );
}
