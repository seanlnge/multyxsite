"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useState } from "react";
import { Input } from "~/app/components/ui/input";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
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
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import { useEffect } from "react";

export default function SignalModal({ node }: { node: WorkspaceNode<"signal"> }) {
    const { editor } = useEditor();
    
    // Local state for editing typeString
    const [typeString, setTypeString] = useState("");
    
    // Initialize typeString
    useEffect(() => void setTypeString(node.node.typeString), [node.node.typeString, setTypeString]);

    // Update typeString in editor and local state
    const updateTypeString = (newTypeString: string) => {
        setTypeString(newTypeString);
        editor.updateNode<"signal">(node.nodeId, {
            node: {
                typeString: newTypeString
            }
        });
    };

    return (
        <div>
            <div className="flex flex-row gap-2 p-4 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <NodeNameEditor 
                        nodeId={node.nodeId} 
                        nodeName={node.nodeName} 
                    >
                        <span className="text-2xl font-semibold">
                            {node.nodeName}
                        </span>
                    </NodeNameEditor>
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-slate-500/20 text-slate-700 dark:text-slate-300">Signal</span>
                </h1>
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
                                Are you sure you want to delete &quot;{node.nodeName}&quot;? This action cannot be undone.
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

            <div className="flex flex-col gap-4 p-2">
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Type String</label>
                    <Input
                        value={typeString}
                        onChange={(e) => updateTypeString(e.target.value)}
                        placeholder="Enter type string (e.g., string, number, boolean)"
                        className="font-mono"
                    />
                    <p className="text-xs text-gray-500">
                        This defines the data type that will be sent/received by this signal node.
                    </p>
                </div>
            </div>
        </div>
    );
}
