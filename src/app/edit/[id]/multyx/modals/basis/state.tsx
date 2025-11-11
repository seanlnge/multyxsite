"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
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
import { Switch } from "~/app/components/ui/switch";
import { Label } from "~/app/components/ui/label";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";

export default function StateModal({ node }: { node: WorkspaceNode<"state"> }) {
    const { editor } = useEditor();

    const updatePerClient = (checked: boolean) => {
        editor.updateNode<"state">(node.nodeId, {
            node: {
                perClient: checked
            }
        });
    };

    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full overflow-y-auto">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <div className="flex flex-row gap-2 items-center">
                    <span className="text-2xl font-semibold">State</span>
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
                                Are you sure you want to delete this state node? This action cannot be undone.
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
                    A state node stores persistent data that can be accessed by functions. The code defines the initial state value.
                </div>

                <div className="flex flex-col gap-4">
                    <div className="flex items-center space-x-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-800">
                        <div className="flex-1">
                            <Label htmlFor="per-client" className="text-sm font-medium">
                                Per Client State
                            </Label>
                            <p className="text-xs text-gray-500 mt-1">
                                {node.node.perClient 
                                    ? "Each client has their own copy of this state" 
                                    : "This state is shared globally across all clients"}
                            </p>
                        </div>
                        <Switch
                            id="per-client"
                            checked={node.node.perClient}
                            onCheckedChange={updatePerClient}
                        />
                    </div>

                    <div className="p-4 border rounded-lg bg-blue-50 dark:bg-blue-950/20">
                        <h4 className="text-sm font-semibold mb-2 text-blue-900 dark:text-blue-100">
                            About State Nodes
                        </h4>
                        <ul className="text-xs text-blue-800 dark:text-blue-200 space-y-1 list-disc list-inside">
                            <li>State nodes store data that persists across function calls</li>
                            <li>Use the code editor to define the initial state value</li>
                            <li>Access state in functions using <code className="bg-blue-200 dark:bg-blue-900 px-1 rounded">state.get()</code></li>
                            <li>Update state using <code className="bg-blue-200 dark:bg-blue-900 px-1 rounded">state.set()</code></li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}
