"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2, Plus } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useState, useMemo } from "react";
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

export default function CallModal({ node }: { node: WorkspaceNode<"call"> }) {
    const { state, editor } = useEditor();
    
    // Get all function nodes for selection
    const functionNodes = useMemo(() => {
        return Object.values(state.nodes).filter(n => n.nodeType === "function");
    }, [state.nodes]);
    
    // Get all workflow nodes for then selection
    const workflowNodes = useMemo(() => {
        return Object.values(state.nodes).filter(n => 
            ["trigger", "call", "switch", "race"].includes(n.nodeType)
        );
    }, [state.nodes]);

    const addArgument = () => {
        const newArgument = {
            name: "",
            value: ""
        };
        
        editor.updateNode(node.nodeId, {
            ...node,
            node: {
                ...node.node,
                arguments: [...node.node.arguments, newArgument]
            }
        });
    };

    const removeArgument = (index: number) => {
        const newArguments = node.node.arguments.filter((_, i) => i !== index);
        
        editor.updateNode(node.nodeId, {
            ...node,
            node: {
                ...node.node,
                arguments: newArguments
            }
        });
    };

    const updateArgument = (index: number, field: "name" | "value", value: string) => {
        const newArguments = [...node.node.arguments];
        if(field === "value") {
            newArguments[index] = { name: newArguments[index]?.name ?? "", value: value };
        } else {
            newArguments[index] = { name: value, value: newArguments[index]?.value ?? "" };
        }
        
        editor.updateNode(node.nodeId, { ...node, node: { ...node.node, arguments: newArguments } });
    };

    const updateFunctionUuid = (value: string) => {
        editor.updateNode(node.nodeId, {
            ...node,
            node: {
                ...node.node,
                functionUuid: value
            }
        });
    };

    const updateThen = (value: string) => {
        editor.updateNode(node.nodeId, {
            ...node,
            node: {
                ...node.node,
                then: value === "" ? undefined : value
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

    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <div className="flex flex-row gap-2 items-center">
                    <span className="text-2xl font-semibold">Call</span>
                    <span className="text-gray-500 font-medium">Workflow Node</span>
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
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-lg font-semibold">Arguments</h3>
                            <Button onClick={addArgument} size="sm">
                                <Plus className="w-4 h-4 mr-2" />
                                Add Argument
                            </Button>
                        </div>

                        {node.node.arguments.length === 0 ? (
                            <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
                                <p className="text-gray-500 text-sm">No arguments added yet</p>
                                <p className="text-xs text-gray-400 mt-1">
                                    Add arguments to pass to the function
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {node.node.arguments.map((arg, index) => (
                                    <div key={index} className="p-3 border rounded-lg bg-gray-50 dark:bg-gray-800">
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-sm font-medium">Argument {index + 1}</span>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeArgument(index)}
                                                className="hover:bg-red-500/10 text-red-500"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                        
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="text-xs text-gray-600 mb-1 block">Name</label>
                                                <Input
                                                    value={arg.name}
                                                    onChange={(e) => updateArgument(index, "name", e.target.value)}
                                                    placeholder="Parameter name"
                                                />
                                            </div>
                                            
                                            <div>
                                                <label className="text-xs text-gray-600 mb-1 block">Value</label>
                                                <Input
                                                    value={arg.value}
                                                    onChange={(e) => updateArgument(index, "value", e.target.value)}
                                                    placeholder="Parameter value"
                                                />
                                            </div>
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
                                    value={node.node.context.name}
                                    onChange={(e) => editor.updateNode(node.nodeId, {
                                        node: {
                                            ...node.node,
                                            context: {
                                                name: e.target.value,
                                                type: node.node.context.type
                                            }
                                        }
                                    })}
                                    placeholder="Result"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-600 mb-1 block">Context Type</label>
                                <Input
                                    value={node.node.context.type}
                                    onChange={(e) => editor.updateNode(node.nodeId, {
                                        node: {
                                            ...node.node,
                                            context: {
                                                name: node.node.context.name,
                                                type: e.target.value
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

                    <div>
                        <label className="text-sm font-medium mb-2 block">Then</label>
                        <Select
                            value={node.node.then ?? ""}
                            onValueChange={updateThen}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="No next step (finish workflow)" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="">No next step (finish workflow)</SelectItem>
                                {workflowNodes.map((workflowNode) => (
                                    <SelectItem key={workflowNode.nodeId} value={workflowNode.nodeId}>
                                        {workflowNode.nodeType.charAt(0).toUpperCase() + workflowNode.nodeType.slice(1)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-500 mt-1">
                            Next workflow step after this function call completes
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
