"use client";

import { useMemo } from "react";
import { Button } from "~/app/components/ui/button";
import type { WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { getPreviousContextBlocks, getInitiatorForNode } from "../../graphview/workflow/workflowUtils";
import { NODE_INFO } from "../../nodes/nodeInfo";

export default function LoopModal({ node }: { node: WorkspaceNode<"loop"> }) {
    const { editor, state } = useEditor();
    const loop = node.node;

    // Get previous context blocks for expression type hints
    const contextBlocks = useMemo(() => {
        const initiatorId = getInitiatorForNode(node.nodeId, state.nodes);
        if (!initiatorId) return [];
        return getPreviousContextBlocks(node.nodeId, state.nodes, initiatorId);
    }, [node.nodeId, state.nodes]);

    const updateIterableExpression = (iterableExpression: string) => {
        editor.updateNode<"loop">(node.nodeId, {
            node: { iterableExpression }
        });
    };

    const updateContextName = (name: string) => {
        editor.updateNode<"loop">(node.nodeId, {
            node: { context: { name: name || "element", type: loop.context?.type ?? "any" } }
        });
    };

    const updateContextType = (type: string) => {
        editor.updateNode<"loop">(node.nodeId, {
            node: { context: { name: loop.context?.name ?? "element", type: type || "any" } }
        });
    };

    return (
        <div className="flex flex-col gap-3 p-3 w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <div className="flex items-start justify-between">
                <div className="flex flex-col gap-1">
                    <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Editing Loop Node</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{NODE_INFO.loop.shortDescription}</div>
                </div>
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Iterable expression</label>
                <SingleLineCodeEditor
                    value={loop.iterableExpression || ""}
                    language="ts"
                    onChange={updateIterableExpression}
                    allowedNodeIds={Object.keys(state.nodes)}
                    nodesMap={state.nodes}
                    contextBlocks={contextBlocks}
                />
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Context name</label>
                <SingleLineCodeEditor
                    value={loop.context?.name ?? "element"}
                    language="ts"
                    onChange={updateContextName}
                    allowedNodeIds={Object.keys(state.nodes)}
                    nodesMap={state.nodes}
                    contextBlocks={contextBlocks}
                />
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Context type</label>
                <SingleLineCodeEditor
                    value={loop.context?.type ?? "any"}
                    language="ts"
                    onChange={updateContextType}
                    allowedNodeIds={Object.keys(state.nodes)}
                    nodesMap={state.nodes}
                    contextBlocks={contextBlocks}
                />
            </div>
        </div>
    );
}


