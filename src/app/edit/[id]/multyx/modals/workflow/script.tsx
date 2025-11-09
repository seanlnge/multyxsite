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
import { useEditor } from "../../reducer/provider";

export default function ScriptModal({ node }: { node: WorkspaceNode<"script"> }) {
    const { editor } = useEditor();

    const updateContextName = (value: string) => {
        editor.updateNode<"script">(node.nodeId, {
            node: {
                context: {
                    name: value,
                    type: node.node.context.type
                }
            }
        });
    };

    const updateContextType = (value: string) => {
        editor.updateNode<"script">(node.nodeId, {
            node: {
                context: {
                    name: node.node.context.name,
                    type: value
                }
            }
        });
    };

    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full overflow-y-auto">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <div className="flex flex-row gap-2 items-center">
                    <span className="text-2xl font-semibold">Script</span>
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