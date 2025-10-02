"use client";

import { Button } from "~/app/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useEffect } from "react";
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

export default function DisplayModal({ node }: { node: WorkspaceNode<"display"> }) {
    const { state, editor } = useEditor();
    
    useEffect(() => {
        if(state.currentNode && state.currentNode.nodeId === node.nodeId) {
            editor.openCode(node.node.code.uuid);
        }
    }, [node.node.code.uuid, state.currentNode, node.nodeId, editor]);
    
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;
    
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
                    <span className="text-gray-500 font-medium capitalize">Display</span>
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
            
            <div className="p-2 h-full w-full flex flex-col gap-1">
                <div className="p-2">
                    <span className="font-semibold font-header text-lg">Frontend Code</span>
                </div>
                <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                    <div className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                        <span className="text-sm font-medium capitalize">HTML</span>
                        <Button variant="ghost" size="icon" className="hover:bg-blue-500/10 ml-auto" onClick={() => editor.openCode(node.node.html.uuid)}>
                            <Pencil className="w-4 h-4 text-blue-500" />
                        </Button>
                    </div>
                    <div className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                        <span className="text-sm font-medium capitalize">CSS</span>
                        <Button variant="ghost" size="icon" className="hover:bg-blue-500/10 ml-auto" onClick={() => editor.openCode(node.node.css.uuid)}>
                            <Pencil className="w-4 h-4 text-blue-500" />
                        </Button>
                    </div>
                    <div className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                        <span className="text-sm font-medium capitalize">JavaScript</span>
                        <Button variant="ghost" size="icon" className="hover:bg-blue-500/10 ml-auto" onClick={() => editor.openCode(node.node.code.uuid)}>
                            <Pencil className="w-4 h-4 text-blue-500" />
                        </Button>
                    </div>
                </div>  
            </div>
        </div>
    );
}
