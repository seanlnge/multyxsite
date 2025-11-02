"use client";

import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Trash2 } from "lucide-react";
import type { WorkspaceNode } from "../reducer/types";
import { useEditor } from "../reducer/provider";
import CodeEditor from "../code/code";

export default function ScriptModal({ node }: { node: WorkspaceNode<"script"> }) {
    const { editor } = useEditor();
    const script = node.node;

    return (
        <div className="flex flex-col h-full w-full gap-4 p-4">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Script</h1>
                <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => editor.delete(node.nodeId)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
            </div>

            <div className="flex flex-col gap-3">
                <label className="text-sm font-medium">Context Block</label>
                <div className="grid grid-cols-2 gap-2">
                    <Input
                        placeholder="name"
                        value={script.context?.name ?? "Result"}
                        onChange={(e) => editor.updateNode(node.nodeId, {
                            node: { context: { name: e.target.value || "Result", type: script.context?.type ?? "any" } }
                        } as Partial<WorkspaceNode<"script">>)}
                    />
                    <Input
                        placeholder="type"
                        value={script.context?.type ?? "any"}
                        onChange={(e) => editor.updateNode(node.nodeId, {
                            node: { context: { name: script.context?.name ?? "Result", type: e.target.value || "any" } }
                        } as Partial<WorkspaceNode<"script">>)}
                    />
                </div>
                <p className="text-xs text-gray-500">Data produced by this script.</p>
            </div>

            <div className="flex-1">
                <CodeEditor />
            </div>
        </div>
    );
}

