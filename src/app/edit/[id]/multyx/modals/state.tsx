"use client";

import { Button } from "~/app/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { ScrollArea } from "~/app/components/ui/scroll-area";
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
import { useEffect } from "react";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import { Switch } from "~/app/components/ui/switch";

export default function StateModal({ node }: { node: WorkspaceNode<"state"> }) {
    const { editor } = useEditor();

    useEffect(() => void editor.openCode(node.node.code.uuid), [editor, node.node.code.uuid]);

    return (
        <div className="flex flex-col h-full w-full gap-2 p-4">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <div className="flex flex-row gap-2 items-center">
                    <NodeNameEditor nodeId={node.nodeId} nodeName={node.nodeName}>
                        <span className="text-2xl font-semibold">
                            {node.nodeName}
                        </span>
                    </NodeNameEditor>
                    <span className="text-gray-500 font-medium capitalize">State</span>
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
            <div className="flex flex-col h-full w-full gap-2">
                <ScrollArea>
                    <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                        <div className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                            <span className="text-sm font-medium">Code</span>
                            <Button variant="ghost" size="icon" className="hover:bg-blue-500/10 ml-auto" onClick={() => editor.openCode(node.node.code.uuid)}>
                                <Pencil className="w-4 h-4 text-blue-500" />
                            </Button>
                        </div>
                        <div className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                            <div className="flex flex-col">
                                <span className="text-sm font-medium">Per Client</span>
                                <span className="text-xs text-gray-500">Check state for each client individually</span>
                            </div>
                            <Switch 
                                checked={node.node.perClient ?? false}
                                onCheckedChange={(checked) => editor.updateNode(node.nodeId, {
                                    ...node,
                                    node: {
                                        ...node.node,
                                        perClient: checked
                                    }
                                })}
                            />
                        </div>
                    </div>    
                </ScrollArea>
            </div>
        </div>
    );
}
