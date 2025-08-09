"use client";

import type { EditorState, EditorStateAPI } from "../reducer/types";
import { Button } from "~/app/components/ui/button";
import { Trash2, Settings } from "lucide-react";
import { WorkspaceNode } from "~/server/db/schema";
import { useEffect, useState } from "react";
import { Input } from "~/app/components/ui/input";
import { Plus } from "lucide-react";
import NodeNameEditor from "../components/nodenameeditor";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogTrigger,
} from "~/app/components/ui/dialog";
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
import { useEditor } from "../reducer/provider";

// Type highlighting component
const TypeDisplay = ({ type }: { type: string }) => {
    const getTypeColor = (type: string) => {
        if(type === "Client") return "text-yellow-500";
        if(type === "Client[]") return "text-yellow-500";
        if(type === "Interactive") return "text-blue-500";
        if(type === "Trigger") return "text-red-500";
        if(type === "Multyx") return "text-purple-500";
        return "text-m-black dark:text-m-white";
    };

    return (
        <div className="flex flex-row items-center">
            <span className={`font-mono ${getTypeColor(type)}`}>
                {type}
            </span>
        </div>
    );
};

export default function SpaceModal({ node }: { node: WorkspaceNode<"space"> }) {
    const { state, editor } = useEditor();
    
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;

    useEffect(() => {
        editor.openCode(node.node.code.uuid);
    }, [node.node.code.uuid]);
    
    return (
        <div>
            <div className="flex flex-row gap-2 p-4 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <NodeNameEditor 
                        nodeId={state.currentNode.nodeId} 
                        nodeName={state.currentNode.nodeName} 
                    >
                        <span className="text-2xl font-semibold">
                            {state.currentNode.nodeName}
                        </span>
                    </NodeNameEditor>
                    <span className="text-gray-500 font-medium capitalize">Space</span>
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
                                Are you sure you want to delete "{state.currentNode?.nodeName}"? This action cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                                onClick={() => editor.delete(state.currentNode!.nodeId)}
                                className="bg-red-500 hover:bg-red-600"
                            >
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
            
            <div className="flex flex-col gap-2 p-4">
                <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold text-lg">Parameters</div>
                </div>
            </div>
        </div>
    );
}