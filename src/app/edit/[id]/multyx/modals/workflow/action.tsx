"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useMemo, useEffect } from "react";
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
import { Input } from "~/app/components/ui/input";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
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
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-cyan-500/20 text-cyan-700 dark:text-cyan-300">Action</span>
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
                                Are you sure you want to delete this action node? This action cannot be undone.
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
                <div className="text-sm text-gray-600">
                    {actionParams?.description || "An action node performs an operation on a basis node."}
                </div>

                <div className="flex flex-col gap-4">
                    <div>
                        <label className="text-sm font-medium mb-2 block">Basis Type</label>
                        <Input
                            value={node.node.action.basisType.charAt(0).toUpperCase() + node.node.action.basisType.slice(1)}
                            disabled
                            className="bg-gray-100 dark:bg-gray-800 cursor-not-allowed"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            The type of basis node this action operates on (cannot be changed)
                        </p>
                    </div>

                    <div>
                        <label className="text-sm font-medium mb-2 block">Basis Node</label>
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
                        <p className="text-xs text-gray-500 mt-1">
                            Select which {node.node.action.basisType} node this action operates on
                        </p>
                    </div>

                    <div>
                        <label className="text-sm font-medium mb-2 block">Action Type</label>
                        <Input
                            value={node.node.action.actionType}
                            disabled
                            className="bg-gray-100 dark:bg-gray-800 cursor-not-allowed"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            The action to perform (cannot be changed)
                        </p>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-lg font-semibold">Arguments</h3>
                        </div>

                        {!actionParams?.parameters || actionParams.parameters.length === 0 ? (
                            <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
                                <p className="text-gray-500 text-sm">No Arguments</p>
                                <p className="text-xs text-gray-400 mt-1">
                                    This action does not require any parameters
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {actionParams.parameters.map((param) => (
                                    <div key={param.name} className="p-3 border rounded-lg bg-gray-50 dark:bg-gray-800">
                                        <div className="flex flex-col gap-2">
                                            <div className="flex justify-between items-center">
                                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    {param.name}
                                                    {param.description && (
                                                        <span className="ml-2 text-xs font-normal text-gray-500">
                                                            - {param.description}
                                                        </span>
                                                    )}
                                                </label>
                                                <span className="text-xs px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-mono">
                                                    {param.type}
                                                </span>
                                            </div>
                                            
                                            <div className="border border-gray-300 dark:border-gray-700 rounded-md overflow-hidden">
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
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {actionParams?.context && (
                        <div>
                            <label className="text-sm font-medium mb-2 block">Context Block</label>
                            <div className="p-4 border rounded-lg bg-gray-50 dark:bg-gray-800 space-y-3">
                                <div className="text-sm text-gray-600 mb-2">
                                    {actionParams.context.description}
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="text-xs text-gray-600 mb-1 block">Context Name</label>
                                        <Input
                                            defaultValue={node.node.context?.name || "result"}
                                            onBlur={(e) => editor.updateNode<"action">(node.nodeId, {
                                                node: {
                                                    ...node.node,
                                                    context: {
                                                        name: e.target.value,
                                                        type: actionParams.context?.type || "any"
                                                    }
                                                }
                                            })}
                                            placeholder="result"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs text-gray-600 mb-1 block">Context Type</label>
                                        <Input
                                            value={actionParams.context.type}
                                            disabled
                                            className="bg-gray-100 dark:bg-gray-800 cursor-not-allowed"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
}
