"use client";

import { Copy, MoveUp, Pencil, Trash2 } from "lucide-react";
import { EditorState, EditorStateDispatch } from "../editor";
import { Button } from "~/app/components/ui/button";
import { ScrollArea } from "~/app/components/ui/scroll-area";

export default function ListView({ editorState, editorStateDispatch }: { editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    console.log(editorState.nodes);
    return (
        <ScrollArea className="h-full">
            <div className="flex flex-col gap-2 p-2">
                { Object.values(editorState.nodes).map(node => (
                    <div key={node.node.nodeId} className="flex flex-row gap-2 p-2 bg-black/10 dark:bg-white/10 rounded-md">
                        <div className="flex flex-col gap-0 w-64 cursor-pointer" onClick={() => editorStateDispatch({ action: "open", content: node.node.nodeId })}>
                            <h1 className="truncate">
                                {node.node.nodeType == "function" && node.node.nodeSettings.name}
                                {node.node.nodeType == "variable" && node.node.nodeSettings.name}
                                {node.node.nodeType == "event" && `${editorState.nodes[node.node.nodeSettings.parentId]!.node.nodeSettings.name} → ${node.node.nodeSettings.event}`}
                                {node.node.nodeType == "plugin" && node.node.nodeSettings.name}
                                {node.node.nodeType == "trigger" && node.node.nodeSettings.name}
                            </h1>
                            {
                                node.node.nodeType == "function" && (
                                    <p className="text-sm text-gray-500 truncate">{node.node.nodeSettings.arguments || "any"} → {node.node.nodeSettings.returnType || "auto"}</p>
                                )
                            }
                            {
                                node.node.nodeType == "variable" && (
                                    <p className="text-sm text-gray-500 truncate">{node.node.nodeSettings.type || "any"}</p>
                                )
                            }
                            <p className="text-sm text-gray-500 font-medium truncate mt-auto capitalize">{node.node.nodeType}</p>
                        </div>
                        <div className="grid grid-cols-2 grid-rows-2 gap-2 ml-auto items-center justify-center">
                            <Button className="bg-red-500/10" size="icon" onClick={() => editorStateDispatch({ action: "delete", content: node.node.nodeId })}>
                                <Trash2 className="w-2 h-2 text-red-500" />
                            </Button>
                            <Button className="bg-yellow-500/10" size="icon" onClick={() => editorStateDispatch({ action: "rename", content: node.node.nodeId })}>
                                <Pencil className="w-2 h-2 text-yellow-500" />
                            </Button>
                            <Button className="bg-green-500/10" size="icon" onClick={() => editorStateDispatch({ action: "duplicate", content: node.node.nodeId })}>
                                <Copy className="w-2 h-2 text-green-500" />
                            </Button>
                            <Button className="bg-blue-500/10" size="icon" onClick={() => editorStateDispatch({ action: "move", content: node.node.nodeId })}>
                                <MoveUp className="w-2 h-2 text-blue-500" />
                            </Button>
                        </div>
                    </div>
                )) }
            </div>
        </ScrollArea>
    );
}