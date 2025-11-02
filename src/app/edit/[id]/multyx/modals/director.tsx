"use client";

import { Button } from "~/app/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { Trash2 } from "lucide-react";
import type { WorkspaceNode } from "../reducer/types";
import { useEditor } from "../reducer/provider";

export default function DirectorModal({ node }: { node: WorkspaceNode<"director"> }) {
    const { editor, state } = useEditor();
    const director = node.node;

    const displayNodes = Object.values(state.nodes).filter(n => n.nodeType === "display");

    const updateDisplay = (displayId: string) => {
        editor.updateNode(node.nodeId, { ...node, node: { ...director, displayId } });
    };

    return (
        <div className="flex flex-col h-full w-full gap-4 p-4">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Director</h1>
                <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => editor.delete(node.nodeId)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
            </div>

            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Display</label>
                <Select value={director.displayId || ""} onValueChange={updateDisplay}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select a display" />
                    </SelectTrigger>
                    <SelectContent>
                        {displayNodes.map(d => (
                            <SelectItem key={d.nodeId} value={d.nodeId}>{d.nodeName}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    );
}


