"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useMemo } from "react";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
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
import { getPreviousContextBlocks, getInitiatorForNode } from "../../graphview/workflow/workflowUtils";

export default function CallModal({ node }: { node: WorkspaceNode<"call"> }) {
    const { state, editor } = useEditor();
    
    // Get all function nodes for selection
    const functionNodes = useMemo(() => {
        return Object.values(state.nodes).filter(n => n.nodeType === "function");
    }, [state.nodes]);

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

    const updateFunctionUuid = (value: string) => {
        editor.updateNode<"call">(node.nodeId, {
            node: {
                functionUuid: value
            }
        });
    };

    // Get the selected function to show its parameters
    const selectedFunction: WorkspaceNode<"function"> | null = useMemo(() => {
        if (!node.node.functionUuid) return null;
        return Object.values(state.nodes).find(n => 
            n.nodeType === "function" && n.nodeId === node.node.functionUuid
        ) as WorkspaceNode<"function"> | null;
    }, [node.node.functionUuid, state.nodes]);

    const parameterList = useMemo(() => {
        const fn = state.nodes[node.node.functionUuid] as WorkspaceNode<"function"> | undefined;
        if(!fn) return [];
        return fn.node.parameters;
    }, [node.node.functionUuid, state.nodes]);

    const argumentMap = useMemo(() => {
        return Object.fromEntries(node.node.arguments.map(arg => [arg.name, arg.value]));
    }, [node.node.arguments]);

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
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-green-500/20 text-green-700 dark:text-green-300">Call</span>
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
                                Are you sure you want to delete this call node? This action cannot be undone.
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
                    A call node executes a function with specific arguments and then continues to the next workflow step.
                </div>

                <div className="flex flex-col gap-4">
                    <div>
                        <label className="text-sm font-medium mb-2 block">Function</label>
                        <Select
                            value={node.node.functionUuid}
                            onValueChange={updateFunctionUuid}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select function to call" />
                            </SelectTrigger>
                            <SelectContent>
                                {functionNodes.map((funcNode) => (
                                    <SelectItem key={funcNode.nodeId} value={funcNode.nodeId}>
                                        {funcNode.nodeName}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {selectedFunction && (
                            <p className="text-xs text-gray-500 mt-1">
                                Parameters: {selectedFunction.node.parameters?.map(p => `${p.name}: ${p.typeString}`).join(", ")}
                            </p>
                        )}
                    </div>

                    <div>
                        <h3 className="text-lg font-semibold mb-3">Arguments</h3>

                        {parameterList.length === 0 ? (
                            <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
                                <p className="text-gray-500 text-sm">No Arguments</p>
                                <p className="text-xs text-gray-400 mt-1">
                                    This function does not have any parameters
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {parameterList.map((param, index) => (
                                    <div key={index} className="p-3 border rounded-lg bg-gray-50 dark:bg-gray-800">
                                        <div className="flex items-center justify-between mb-3">
                                            <div>
                                                <span className="text-sm font-medium">{param.name}</span>
                                                <span className="text-xs bg-slate-500/10 font-mono ml-2 px-2 py-1 rounded">{param.typeString}</span>
                                            </div>
                                        </div>
                                        
                                        <div>
                                            <label className="text-xs text-gray-600 mb-1 block">Value</label>
                                            <SingleLineCodeEditor
                                                value={argumentMap[param.name] ?? ""}
                                                language="ts"
                                                onChange={(value) => updateArgument(param.name, value)}
                                                allowedNodeIds={Object.keys(state.nodes)}
                                                nodesMap={state.nodes}
                                                contextBlocks={contextBlocks}
                                                className="border border-gray-300 dark:border-gray-600 rounded"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="text-sm font-medium mb-2 block">Context Block</label>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs text-gray-600 mb-1 block">Context Name</label>
                                <Input
                                    defaultValue={node.node.context?.name ?? "Result"}
                                    onBlur={(e) => editor.updateNode<"call">(node.nodeId, {
                                        node: {
                                            ...node.node,
                                            context: {
                                                name: e.target.value,
                                                type: node.node.context?.type ?? "any"
                                            }
                                        }
                                    })}
                                    placeholder="Result"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-600 mb-1 block">Context Type</label>
                                <Input
                                    defaultValue={node.node.context?.type ?? "any"}
                                    onBlur={(e) => editor.updateNode<"call">(node.nodeId, {
                                        node: {
                                            ...node.node,
                                            context: {
                                                name: node.node.context?.name ?? "Result",
                                                type: e.target.value ?? "any"
                                            }
                                        }
                                    })}
                                    placeholder="any"
                                />
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                            Data returned by the function call
                        </p>
                    </div>

                </div>
            </div>
        </div>
    );
}
