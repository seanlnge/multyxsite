"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2, Plus } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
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
import { Input } from "~/app/components/ui/input";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";

export default function FunctionModal({ node }: { node: WorkspaceNode<"function"> }) {
    const { editor } = useEditor();

    const addParameter = () => {
        const newParameter = {
            name: "",
            typeString: "any"
        };
        
        editor.updateNode(node.nodeId, {
            node: {
                parameters: [...node.node.parameters, newParameter]
            }
        } as Partial<WorkspaceNode<"function">>);
    };

    const removeParameter = (index: number) => {
        const newParameters = node.node.parameters.filter((_, i) => i !== index);
        
        editor.updateNode<"function">(node.nodeId, {
            node: {
                parameters: newParameters
            }
        });
    };

    const updateParameter = (index: number, field: "name" | "typeString", value: string) => {
        const newParameters = [...node.node.parameters];
        const currentParam = newParameters[index];
        if (currentParam) {
            newParameters[index] = field === "name" 
                ? { name: value, typeString: currentParam.typeString }
                : { name: currentParam.name, typeString: value };
            editor.updateNode<"function">(node.nodeId, { 
                node: { 
                    parameters: newParameters 
                }
            });
        }
    };

    const updateReturnType = (value: string) => {
        editor.updateNode<"function">(node.nodeId, {
            node: {
                returnType: value
            }
        });
    };

    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full overflow-y-auto">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <div className="flex flex-row gap-2 items-center">
                    <NodeNameEditor nodeId={node.nodeId} nodeName={node.nodeName}>
                        <span className="text-2xl font-semibold">
                            {node.nodeName}
                        </span>
                    </NodeNameEditor>
                    <span className="text-gray-500 font-medium">Basis Node</span>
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
                                Are you sure you want to delete this function node? This action cannot be undone.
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
                    A function node defines reusable code that can be called in workflows. Configure parameters and return type.
                </div>

                <div className="flex flex-col gap-4">
                    <div>
                        <label className="text-sm font-medium mb-2 block">Return Type</label>
                        <Input
                            value={node.node.returnType}
                            onChange={(e) => updateReturnType(e.target.value)}
                            placeholder="any"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            The TypeScript type returned by this function
                        </p>
                    </div>

                    <div className="bg-white/10 dark:bg-black/10 p-4 rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-lg font-semibold">Parameters</h3>
                            <Button onClick={addParameter} size="sm">
                                <Plus className="w-4 h-4 mr-2" />
                                Add Parameter
                            </Button>
                        </div>

                        {node.node.parameters.length === 0 ? (
                            <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
                                <p className="text-gray-500 text-sm">No Parameters</p>
                                <p className="text-xs text-gray-400 mt-1">
                                    This function does not take any parameters
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {node.node.parameters.map((param, index) => (
                                    <div key={index} className="p-3 flex items-center justify-between">
                                        <div className="grid grid-cols-2 gap-3 flex-1">
                                            <div>
                                                <label className="text-xs text-gray-600 mb-1 block">Parameter Name</label>
                                                <Input
                                                    value={param.name}
                                                    onChange={(e) => updateParameter(index, "name", e.target.value)}
                                                    placeholder="paramName"
                                                />
                                            </div>
                                            
                                            <div>
                                                <label className="text-xs text-gray-600 mb-1 block">Type</label>
                                                <Input
                                                    value={param.typeString}
                                                    onChange={(e) => updateParameter(index, "typeString", e.target.value)}
                                                    placeholder="any"
                                                />
                                            </div>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="ml-2 hover:bg-red-500/10"
                                            onClick={() => removeParameter(index)}
                                        >
                                            <Trash2 className="w-4 h-4 text-red-500" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}