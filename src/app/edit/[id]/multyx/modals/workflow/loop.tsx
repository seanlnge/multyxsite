"use client";

import { useMemo } from "react";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Trash2 } from "lucide-react";
import type { WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { getPreviousContextBlocks, getInitiatorForNode } from "../../graphview/workflow/workflowUtils";

export default function LoopModal({ node }: { node: WorkspaceNode<"loop"> }) {
    const { editor, state } = useEditor();
    const loop = node.node;

    // Get previous context blocks for expression type hints
    const contextBlocks = useMemo(() => {
        const initiatorId = getInitiatorForNode(node.nodeId, state.nodes);
        if (!initiatorId) return [];
        return getPreviousContextBlocks(node.nodeId, state.nodes, initiatorId);
    }, [node.nodeId, state.nodes]);

    const updateIterableExpression = (iterableExpression: string) => {
        editor.updateNode<"loop">(node.nodeId, {
            node: { iterableExpression }
        });
    };

    const updateContextName = (name: string) => {
        editor.updateNode<"loop">(node.nodeId, {
            node: { context: { name: name || "element", type: loop.context?.type ?? "any" } }
        });
    };

    const updateContextType = (type: string) => {
        editor.updateNode<"loop">(node.nodeId, {
            node: { context: { name: loop.context?.name ?? "element", type: type || "any" } }
        });
    };

    const removeAfter = () => {
        editor.updateNode<"loop">(node.nodeId, {
            node: { then: undefined }
        });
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
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-purple-500/20 text-purple-700 dark:text-purple-300">Loop</span>
                </div>
                <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => editor.delete(node.nodeId)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
            </div>

            <div className="flex flex-col gap-3">
                <label className="text-sm font-medium">Iterable Expression</label>
                <SingleLineCodeEditor
                    value={loop.iterableExpression || ""}
                    language="ts"
                    onChange={updateIterableExpression}
                    allowedNodeIds={Object.keys(state.nodes)}
                    nodesMap={state.nodes}
                    contextBlocks={contextBlocks}
                />
                <p className="text-xs text-gray-500">TypeScript expression that evaluates to an iterable (e.g., Client.self.items, Team.clients).</p>
            </div>

            <div className="flex flex-col gap-3">
                <label className="text-sm font-medium">Element Context</label>
                <div className="grid grid-cols-2 gap-2">
                    <Input 
                        placeholder="name" 
                        defaultValue={loop.context?.name ?? "element"} 
                        onBlur={(e) => updateContextName(e.target.value)} 
                    />
                    <Input 
                        placeholder="type" 
                        defaultValue={loop.context?.type ?? "any"} 
                        onBlur={(e) => updateContextType(e.target.value)} 
                    />
                </div>
                <p className="text-xs text-gray-500">Used for the loop's context block (default: element: any).</p>
            </div>

            <div className="flex flex-col gap-2 p-3 border rounded-lg bg-gray-50 dark:bg-gray-800">
                <div className="text-sm font-medium">After Connection</div>
                <p className="text-xs text-gray-500">Optional white edge that runs after the loop completes.</p>
                {loop.then && (
                    <Button variant="secondary" size="sm" onClick={removeAfter}>Remove After</Button>
                )}
                {!loop.then && (
                    <p className="text-xs text-gray-500">Connect from the right output to set.</p>
                )}
            </div>
        </div>
    );
}


