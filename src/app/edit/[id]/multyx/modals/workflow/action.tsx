"use client";

import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useMemo, useEffect } from "react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "~/app/components/ui/select";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { getPreviousContextBlocks, getInitiatorForNode } from "../../graphview/workflow/workflowUtils";
import { ACTION_PARAMETERS } from "../../nodes/nodeInfo";

export default function ActionModal({ node }: { node: WorkspaceNode<"action"> }) {
    const { state, editor } = useEditor();
    
    // Get all basis nodes of the matching type for selection
    const basisNodes = useMemo(() => {
        return Object.values(state.nodes).filter(n => n.nodeType === node.node.action.basisType);
    }, [state.nodes, node.node.action.basisType]);
    

    // Get previous context blocks for expression type hints
    const contextBlocks = useMemo(() => {
        const initiatorId = getInitiatorForNode(node.nodeId, state.nodes);
        if (!initiatorId) return [];
        return getPreviousContextBlocks(node.nodeId, state.nodes, initiatorId);
    }, [node.nodeId, state.nodes]);

    const actionParams = ACTION_PARAMETERS[node.node.action.actionType];

    // Ensure context type matches the definition
    useEffect(() => {
        if (actionParams?.context && node.node.context?.type !== actionParams.context.type) {
            // Update context type if it doesn't match
             editor.updateNode<"action">(node.nodeId, {
                node: {
                    ...node.node,
                    context: {
                        name: node.node.context?.name || "result",
                        type: actionParams.context.type
                    }
                }
            });
        }
    }, [actionParams, node.node.context?.type, node.node.context?.name, node.nodeId, editor, node.node]);


    const getArgumentValue = (name: string) => {
        return node.node.action.arguments?.find(a => a.name === name)?.value || "";
    };

    const setArgumentValue = (name: string, value: string) => {
        const currentArgs = node.node.action.arguments || [];
        const existingIndex = currentArgs.findIndex(a => a.name === name);
        
        let newArgs;
        if (existingIndex >= 0) {
            newArgs = [...currentArgs];
            newArgs[existingIndex] = { name, value };
        } else {
            newArgs = [...currentArgs, { name, value }];
        }
        
        editor.updateNode<"action">(node.nodeId, {
            node: {
                action: {
                    arguments: newArgs
                }
            }
        });
    };

    const updateBasisNode = (value: string) => {
        editor.updateNode<"action">(node.nodeId, {
            node: {
                action: {
                    basisNode: value
                }
            }
        });
    };

    return (
        <div className="flex flex-col gap-3 p-3 w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <div className="flex flex-col gap-1">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Editing Action Node</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{actionParams?.description || "Configure the basis node and arguments."}</div>
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Basis node ({node.node.action.basisType})</label>
                <Select
                    value={node.node.action.basisNode}
                    onValueChange={updateBasisNode}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Select basis node" />
                    </SelectTrigger>
                    <SelectContent>
                        {basisNodes.map((basisNode) => (
                            <SelectItem key={basisNode.nodeId} value={basisNode.nodeId}>
                                {basisNode.nodeName}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Action</label>
                <div className="text-xs font-medium text-slate-900 dark:text-white">{node.node.action.actionType}</div>
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Arguments</label>
                {!actionParams?.parameters || actionParams.parameters.length === 0 ? (
                    <div className="text-xs text-slate-500 dark:text-slate-400">No arguments for this action.</div>
                ) : (
                    <div className="flex flex-col gap-2">
                        {actionParams.parameters.map((param) => (
                            <div key={param.name} className="flex flex-col gap-1 border border-slate-200 dark:border-slate-800 rounded-sm p-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium">{param.name}</span>
                                    <span className="text-[10px] font-mono text-slate-500">{param.type}</span>
                                </div>
                                <SingleLineCodeEditor
                                    value={getArgumentValue(param.name)}
                                    language="ts"
                                    onChange={(value) => setArgumentValue(param.name, value)}
                                    allowedNodeIds={Object.keys(state.nodes)}
                                    nodesMap={state.nodes}
                                    contextBlocks={contextBlocks}
                                    expressionType={param.type}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {actionParams?.context && (
                <div className="grid gap-2">
                    <label className="text-xs text-slate-500 dark:text-slate-400">Context name</label>
                    <SingleLineCodeEditor
                        value={node.node.context?.name || "result"}
                        language="ts"
                        onChange={(value) => editor.updateNode<"action">(node.nodeId, {
                            node: {
                                ...node.node,
                                context: {
                                    name: value,
                                    type: actionParams.context?.type || "any"
                                }
                            }
                        })}
                        allowedNodeIds={Object.keys(state.nodes)}
                        nodesMap={state.nodes}
                        contextBlocks={contextBlocks}
                    />
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Type: {actionParams.context.type}</div>
                </div>
            )}
        </div>
    );
}
