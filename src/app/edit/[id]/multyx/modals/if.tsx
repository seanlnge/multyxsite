"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import type { WorkspaceNode } from "../reducer/types";
import { useEditor } from "../reducer/provider";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";

export default function IfModal({ node }: { node: WorkspaceNode<"if"> }) {
    const { editor, state } = useEditor();
    const ifNode = node.node;

    const updateExpression = (expression: string) => {
        editor.updateNode(node.nodeId, { ...node, node: { ...ifNode, expression } });
    };

    return (
        <div className="flex flex-col h-full w-full gap-4 p-4">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">If</h1>
                <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => editor.delete(node.nodeId)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
            </div>

            <div className="flex flex-col gap-3">
                <label className="text-sm font-medium">Expression</label>
                <SingleLineCodeEditor
                    value={ifNode.expression || ""}
                    language="ts"
                    onChange={updateExpression}
                    allowedNodeIds={Object.keys(state.nodes)}
                    nodesMap={state.nodes}
                />
                <p className="text-xs text-gray-500">Truthy values continue the workflow through the then connection.</p>
            </div>
        </div>
    );
}


