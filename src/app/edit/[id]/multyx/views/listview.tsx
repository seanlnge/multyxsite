"use client";

import { Copy, MoveUp, Pencil, Trash2 } from "lucide-react";
import type { EditorState, EditorStateAPI } from "../reducer/types";
import { Button } from "~/app/components/ui/button";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import NodeNameEditor from "../components/NodeNameEditor";
import { useEditor } from "../reducer/provider";

export default function ListView() {
    const { state, editor } = useEditor();
    
    return (
        <ScrollArea className="h-full">
            <div className="flex flex-col gap-2 p-2">
                { Object.values(state.nodes).map(node => (
                    <div key={node.nodeId} className="flex flex-row gap-2 p-2 bg-black/10 dark:bg-white/10 rounded-md">
                        <div className="flex flex-col gap-0 w-64">
                            <div onClick={() => editor.openNode(node.nodeId)} className="cursor-pointer">
                                <NodeNameEditor 
                                    nodeId={node.nodeId} 
                                    nodeName={node.nodeName} 
                                >
                                    <h1 className="truncate hover:underline">
                                        {node.nodeType == "function" && node.nodeName}
                                        {node.nodeType == "trigger" && node.nodeName}
                                        {node.nodeType == "interactive" && node.nodeName}
                                    </h1>
                                </NodeNameEditor>
                            </div>
                            <p className="text-sm text-gray-500 font-medium truncate mt-auto capitalize">{node.nodeType}</p>
                        </div>
                        <div className="grid grid-cols-1 grid-rows-2 gap-2 ml-auto items-center justify-center">
                            <Button className="bg-red-500/10" size="icon" onClick={() => editor.delete(node.nodeId)}>
                                <Trash2 className="w-2 h-2 text-red-500" />
                            </Button>
                            <Button className="bg-yellow-500/10" size="icon" onClick={() => editor.openNode(node.nodeId)}>
                                <Pencil className="w-2 h-2 text-yellow-500" />
                            </Button>
                        </div>
                    </div>
                )) }
            </div>
        </ScrollArea>
    );
}