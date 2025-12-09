"use client";

import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useMemo } from "react";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import { getPreviousContextBlocks, getInitiatorForNode } from "../../graphview/workflow/workflowUtils";

export default function CallModal({ node }: { node: WorkspaceNode<"call"> }) {
    const { state, editor } = useEditor();
    
    // Get previous context blocks for expression type hints
    const contextBlocks = useMemo(() => {
        const initiatorId = getInitiatorForNode(node.nodeId, state.nodes);
        if (!initiatorId) return [];
        return getPreviousContextBlocks(node.nodeId, state.nodes, initiatorId);
    }, [node.nodeId, state.nodes]);

    const updateArgument = (paramName: string, value: string) => {
        const newArguments = [...node.node.arguments];
        const existingIndex = newArguments.findIndex(arg => arg.name === paramName);
        
        if (existingIndex >= 0) {
            newArguments[existingIndex] = { name: paramName, value };
        } else {
            newArguments.push({ name: paramName, value });
        }
        
        editor.updateNode<"call">(node.nodeId, { node: { arguments: newArguments } });
    };

    const parameterList = useMemo(() => {
        const fn = state.nodes[node.node.functionUuid] as WorkspaceNode<"function"> | undefined;
        if(!fn) return [];
        return fn.node.parameters;
    }, [node.node.functionUuid, state.nodes]);

    const argumentMap = useMemo(() => {
        return Object.fromEntries(node.node.arguments.map(arg => [arg.name, arg.value]));
    }, [node.node.arguments]);

    return (
        <div className="flex flex-col gap-3 p-3 w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <div className="flex flex-col gap-1">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Editing Call Node</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Provide values for the call arguments</div>
            </div>

            {!node.node.functionUuid ? (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                    Select a function for this call node to edit arguments.
                </div>
            ) : (
                <div className="grid gap-2">
                    <label className="text-xs text-slate-500 dark:text-slate-400">Arguments</label>
                    {parameterList.length === 0 ? (
                        <div className="text-xs text-slate-500 dark:text-slate-400">This function has no parameters.</div>
                    ) : (
                        <div className="flex flex-col gap-2">
                            {parameterList.map((param) => (
                                <div key={param.name} className="flex flex-col gap-1 border border-slate-200 dark:border-slate-800 rounded-sm p-2">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-medium">{param.name}</span>
                                        <span className="text-[10px] font-mono text-slate-500">{param.typeString}</span>
                                    </div>
                                    <SingleLineCodeEditor
                                        value={argumentMap[param.name] ?? ""}
                                        language="ts"
                                        onChange={(value) => updateArgument(param.name, value)}
                                        allowedNodeIds={Object.keys(state.nodes)}
                                        nodesMap={state.nodes}
                                        contextBlocks={contextBlocks}
                                    />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
