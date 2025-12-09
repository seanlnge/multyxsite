"use client";

import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { Input } from "~/app/components/ui/input";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";

export default function ReceiveModal({ node }: { node: WorkspaceNode<"receiver"> }) {
    const { state, editor } = useEditor();
    
    // If the node is not a receiver or the current node is not the node, return null
    if(!state.currentNode || node.nodeType != "receiver") return null;
    if(state.currentNode.nodeId != node.nodeId) return null;
    
    return (
        <div className="flex flex-col gap-3 p-3 h-full w-full text-sm">
            <div className="grid gap-2">
                <label htmlFor="signal-name" className="text-xs text-slate-500 dark:text-slate-400">Signal name</label>
                <Input
                    id="signal-name"
                    className="h-8"
                    defaultValue={node.node.signalName ?? ""}
                    onBlur={(e) => editor.updateNode<"receiver">(node.nodeId, {
                        node: { signalName: e.target.value }
                    })}
                    placeholder="signal name"
                />
            </div>

            <div className="grid gap-2">
                <label htmlFor="client-context-name" className="text-xs text-slate-500 dark:text-slate-400">Client context name</label>
                <Input
                    id="client-context-name"
                    className="h-8"
                    defaultValue={node.node.clientContext?.name ?? "Client"}
                    onBlur={(e) => editor.updateNode<"receiver">(node.nodeId, {
                        node: {
                            clientContext: {
                                name: e.target.value,
                                type: node.node.clientContext?.type ?? "Client"
                            }
                        }
                    })}
                    placeholder="Client"
                />
            </div>

            <div className="grid gap-2">
                <label htmlFor="context-name" className="text-xs text-slate-500 dark:text-slate-400">Signal context name</label>
                <Input
                    id="context-name"
                    className="h-8"
                    defaultValue={node.node.context?.name ?? "Signal"}
                    onBlur={(e) => editor.updateNode<"receiver">(node.nodeId, {
                        node: {
                            context: {
                                name: e.target.value,
                                type: node.node.context?.type ?? "any"
                            }
                        }
                    })}
                    placeholder="Signal"
                />
            </div>

            <div className="grid gap-2">
                <label htmlFor="context-type" className="text-xs text-slate-500 dark:text-slate-400">Signal context type</label>
                <Input
                    id="context-type"
                    className="h-8"
                    defaultValue={node.node.context?.type ?? "any"}
                    onBlur={(e) => editor.updateNode<"receiver">(node.nodeId, {
                        node: {
                            context: {
                                name: node.node.context?.name ?? "Signal",
                                type: e.target.value
                            }
                        }
                    })}
                    placeholder="any"
                />
            </div>
        </div>
    );
}
