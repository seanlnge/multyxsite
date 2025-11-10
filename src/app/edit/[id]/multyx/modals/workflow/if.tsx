"use client";

import { useMemo } from "react";
import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import type { WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { getPreviousContextBlocks, getInitiatorForNode } from "../../graphview/workflow/workflowUtils";

export default function IfModal({ node }: { node: WorkspaceNode<"if"> }) {
    const { editor, state } = useEditor();
    const ifNode = node.node;

    // Get previous context blocks for expression type hints
    const contextBlocks = useMemo(() => {
        const initiatorId = getInitiatorForNode(node.nodeId, state.nodes);
        if (!initiatorId) return [];
        return getPreviousContextBlocks(node.nodeId, state.nodes, initiatorId);
    }, [node.nodeId, state.nodes]);

    const updateExpression = (expression: string) => {
        editor.updateNode<"if">(node.nodeId, { node: { expression } });
    };

    return (
        <div className="flex flex-col h-full w-full gap-4 p-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <NodeNameEditor 
                        nodeId={node.nodeId} 
                        nodeName={node.nodeName ?? ""} 
                    >
                        <h1 className="text-2xl font-semibold">
                            {node.nodeName}
                        </h1>
                    </NodeNameEditor>
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-blue-500/20 text-blue-700 dark:text-blue-300">If</span>
                </div>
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
                    contextBlocks={contextBlocks}
                />
                <p className="text-xs text-gray-500">Truthy values continue the workflow through the then connection.</p>
            </div>
        </div>
    );
}


