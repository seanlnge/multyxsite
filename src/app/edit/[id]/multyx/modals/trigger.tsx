"use client";

import { EditorState, EditorStateDispatch } from "../editor";
import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import { WorkspaceNode } from "~/server/db/schema";
import { useEffect } from "react";

export default function TriggerModal({ node, editorState, editorStateDispatch }: { node: WorkspaceNode<"trigger">, editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    // If the node is not a trigger or the current node is not the node, return null
    if(!editorState.current || node.nodeType != "trigger") return null;
    if(editorState.current.nodeId != node.nodeId) return null;

    useEffect(() => {
        editorStateDispatch({ action: "openCode", content: node.node.code });
    }, []);
    
    return (
        <div className="flex flex-row gap-2 p-4 items-center justify-between h-18">
            <h1 className="flex flex-row gap-2 items-center truncate">
                <span className="text-2xl font-semibold">
                    {editorState.current.nodeName}
                </span>
                <span className="text-gray-500 font-medium capitalize">Trigger</span>
            </h1>
            <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => editorStateDispatch({ action: "delete", content: editorState.current!.nodeId })}>
                <Trash2 className="w-4 h-4 text-red-500" />
            </Button>
        </div>
    );
}