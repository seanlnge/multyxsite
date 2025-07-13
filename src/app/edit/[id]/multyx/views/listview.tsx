"use client";

import { Copy, MoveUp, Pencil, Trash2 } from "lucide-react";
import { EditorState, EditorStateDispatch } from "../editor";
import { Button } from "~/app/components/ui/button";
import { ScrollArea } from "~/app/components/ui/scroll-area";

export default function ListView({ editorState, editorStateDispatch }: { editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    return (
        <ScrollArea className="h-full">
            <div className="flex flex-col gap-2 p-2">
                { Object.values(editorState.nodes).map(node => (
                    <div key={node.nodeId} className="flex flex-row gap-2 p-2 bg-black/10 dark:bg-white/10 rounded-md">
                        <div className="flex flex-col gap-0 w-64 cursor-pointer" onClick={() => editorStateDispatch({ action: "openNode", content: node.nodeId })}>
                            <h1 className="truncate">
                                {node.nodeType == "function" && node.nodeName}
                                {node.nodeType == "trigger" && node.nodeName}
                                {node.nodeType == "interactive" && node.nodeName}
                            </h1>
                            <p className="text-sm text-gray-500 font-medium truncate mt-auto capitalize">{node.nodeType}</p>
                        </div>
                        <div className="grid grid-cols-1 grid-rows-2 gap-2 ml-auto items-center justify-center">
                            <Button className="bg-red-500/10" size="icon" onClick={() => editorStateDispatch({ action: "delete", content: node.nodeId })}>
                                <Trash2 className="w-2 h-2 text-red-500" />
                            </Button>
                            <Button className="bg-yellow-500/10" size="icon" onClick={() => editorStateDispatch({ action: "rename", content: node.nodeId })}>
                                <Pencil className="w-2 h-2 text-yellow-500" />
                            </Button>
                        </div>
                    </div>
                )) }
            </div>
        </ScrollArea>
    );
}