"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import type { WorkspaceNode } from "../../reducer/types";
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
import { Switch } from "~/app/components/ui/switch";
import { useEditor } from "../../reducer/provider";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";

export default function ScriptModal({ node }: { node: WorkspaceNode<"script"> }) {
    const { editor } = useEditor();

    const updateContextName = (value: string) => {
        editor.updateNode<"script">(node.nodeId, {
            node: {
                context: {
                    name: value,
                    type: node.node.context?.type ?? "any"
                }
            }
        });
    };

    const updateContextType = (value: string) => {
        editor.updateNode<"script">(node.nodeId, {
            node: {
                context: {
                    name: node.node.context?.name ?? "Result",
                    type: value
                }
            }
        });
    };

    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full overflow-y-auto">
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
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-rose-500/20 text-rose-700 dark:text-rose-300">Script</span>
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
                                Are you sure you want to delete this script node? This action cannot be undone.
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
                    A script node executes custom code in a workflow and returns a context value for subsequent nodes.
                </div>

                <div className="flex flex-col gap-4">
                    <div>
                        <div className="flex items-center justify-between p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 mb-4">
                            <div>
                                <div className="font-medium text-gray-900 dark:text-gray-100">Enable Context Block</div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">
                                    Add a context variable to store the result
                                </div>
                            </div>
                            <Switch
                                checked={!!node.node.context}
                                onCheckedChange={(checked) => {
                                    if (checked) {
                                        editor.updateNode<"script">(node.nodeId, {
                                            node: {
                                                context: {
                                                    name: "Result",
                                                    type: "any"
                                                }
                                            }
                                        });
                                    } else {
                                        editor.updateNode<"script">(node.nodeId, {
                                            node: {
                                                context: undefined
                                            }
                                        });
                                    }
                                }}
                            />
                        </div>

                        {node.node.context && (
                            <div>
                                <label className="text-sm font-medium mb-2 block">Context Block</label>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="text-xs text-gray-600 mb-1 block">Context Name</label>
                                        <Input
                                            value={node.node.context.name}
                                            onChange={(e) => updateContextName(e.target.value)}
                                            placeholder="result"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs text-gray-600 mb-1 block">Context Type</label>
                                        <Input
                                            value={node.node.context.type}
                                            onChange={(e) => updateContextType(e.target.value)}
                                            placeholder="any"
                                        />
                                    </div>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                    Data returned by this script that can be used in subsequent workflow nodes
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="p-4 border rounded-lg bg-blue-50 dark:bg-blue-950/20">
                        <h4 className="text-sm font-semibold mb-2 text-blue-900 dark:text-blue-100">
                            About Script Nodes
                        </h4>
                        <ul className="text-xs text-blue-800 dark:text-blue-200 space-y-1 list-disc list-inside">
                            <li>Script nodes execute custom code within a workflow</li>
                            <li>Use the code editor to write the script logic</li>
                            <li>Return a value that will be available as the context in following nodes</li>
                            <li>Access previous context blocks from earlier nodes in the workflow</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}