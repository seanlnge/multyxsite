"use client";

import { EditorState, EditorStateAPI } from "../editor";
import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import { WorkspaceNode } from "~/server/db/schema";
import { useEffect } from "react";

export default function TriggerModal({ node, state, editor }: { node: WorkspaceNode<"trigger">, state: EditorState, editor: EditorStateAPI }) {
    // If the node is not a trigger or the current node is not the node, return null
    if(!state.currentNode || node.nodeType != "trigger") return null;
    if(state.currentNode.nodeId != node.nodeId) return null;

    useEffect(() => {
        editor.openCode(node.node.code);
    }, [node.node.code]);
    
    return (
        <div className="flex flex-row gap-2 p-4 items-center justify-between h-18">
            <h1 className="flex flex-row gap-2 items-center truncate">
                <span className="text-2xl font-semibold">
                    {state.currentNode.nodeName}
                </span>
                <span className="text-gray-500 font-medium capitalize">Trigger</span>
            </h1>
            <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => editor.delete(state.currentNode!.nodeId)}>
                <Trash2 className="w-4 h-4 text-red-500" />
            </Button>
        </div>
    );
}