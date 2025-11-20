"use client";

import { useMemo } from "react";
import { Button } from "~/app/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { Trash2 } from "lucide-react";
import type { WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { getPreviousContextBlocks, getInitiatorForNode } from "../../graphview/workflow/workflowUtils";

export default function DirectorModal({ node }: { node: WorkspaceNode<"director"> }) {
    const { editor, state } = useEditor();

    const displayNodes = Object.values(state.nodes).filter(n => n.nodeType === "display");

    // Get previous context blocks for expression type hints
    const contextBlocks = useMemo(() => {
        const initiatorId = getInitiatorForNode(node.nodeId, state.nodes);
        if (!initiatorId) return [];
        return getPreviousContextBlocks(node.nodeId, state.nodes, initiatorId);
    }, [node.nodeId, state.nodes]);

    const updateDisplay = (displayId: string) => {
        editor.updateNode<"director">(node.nodeId, { node: { displayId } });
    };

    const updateSendExpression = (sendExpression: string) => {
        editor.updateNode<"director">(node.nodeId, { node: { sendExpression } });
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
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">Director</span>
                </div>
                <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => editor.delete(node.nodeId)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
            </div>

            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Display</label>
                <Select value={node.node.displayId || ""} onValueChange={updateDisplay}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select a display" />
                    </SelectTrigger>
                    <SelectContent>
                        {displayNodes.map(d => (
                            <SelectItem key={d.nodeId} value={d.nodeId}>{d.nodeName}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <p className="text-xs text-gray-500">
                    Select which display node to show to clients
                </p>
            </div>

            <div className="flex flex-col gap-2" id="client-director-input">
                <label className="text-sm font-medium">Send To (Expression)</label>
                <SingleLineCodeEditor
                    value={node.node.sendExpression ?? ""}
                    language="ts"
                    onChange={updateSendExpression}
                    allowedNodeIds={Object.keys(state.nodes)}
                    nodesMap={state.nodes}
                    contextBlocks={contextBlocks}
                    expressionType="Client | Client[]"
                />
                <p className="text-xs text-gray-500">
                    TypeScript expression that evaluates to Client or Client[] to send the display to (e.g., Client, Team.clients)
                </p>
            </div>
        </div>
    );
}


