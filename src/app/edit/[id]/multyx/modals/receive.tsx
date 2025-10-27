"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import { Input } from "~/app/components/ui/input";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "~/app/components/ui/alert-dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "~/app/components/ui/select";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";

export default function ReceiveModal({ node }: { node: WorkspaceNode<"receiver"> }) {
    const { state, editor } = useEditor();
    
    // If the node is not a receiver or the current node is not the node, return null
    if(!state.currentNode || node.nodeType != "receiver") return null;
    if(state.currentNode.nodeId != node.nodeId) return null;
    
    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full">
            {/* Title for receiver */}
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <NodeNameEditor 
                        nodeId={state.currentNode.nodeId} 
                        nodeName={("nodeName" in state.currentNode ? state.currentNode.nodeName : (state.currentNode as any).nodeId) ?? ""} 
                    >
                        <span className="text-2xl font-semibold">
                            {"nodeName" in state.currentNode ? state.currentNode.nodeName : (state.currentNode as any).nodeId}
                        </span>
                    </NodeNameEditor>
                    <span className="text-gray-500 font-medium">Receiver</span>
                </h1>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="hover:bg-red-500/10">
                            <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete Node</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to delete &quot;{state.currentNode.nodeName}&quot;? This action cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                                onClick={() => editor.delete(state.currentNode!.nodeId)}
                                className="bg-red-500 hover:bg-red-600"
                            >
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>

            {/* Context Block */}
            <div className="flex flex-col gap-4">
                <h2 className="text-lg font-semibold">Context Block</h2>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label htmlFor="context-name" className="text-sm font-medium">Context Name</label>
                        <Input
                            id="context-name"
                            value={node.node.context.name}
                            onChange={(e) => editor.updateNode(node.nodeId, {
                                node: {
                                    ...node.node,
                                    context: {
                                        name: e.target.value,
                                        type: node.node.context.type
                                    }
                                }
                            })}
                            placeholder="Message"
                        />
                    </div>
                    <div className="space-y-2">
                        <label htmlFor="context-type" className="text-sm font-medium">Context Type</label>
                        <Input
                            id="context-type"
                            value={node.node.context.type}
                            onChange={(e) => editor.updateNode(node.nodeId, {
                                node: {
                                    ...node.node,
                                    context: {
                                        name: node.node.context.name,
                                        type: e.target.value
                                    }
                                }
                            })}
                            placeholder="any"
                        />
                    </div>
                </div>
            </div>

            {/* Then */}
            <div className="flex flex-col gap-4">
                <h2 className="text-lg font-semibold">Then</h2>
                <div className="text-sm text-gray-600 mb-2">
                    Choose the next workflow step when this receiver receives a message
                </div>
                <Select 
                    value={node.node.then ?? "none"}
                    onValueChange={(value) => editor.updateNode(node.nodeId, {
                        node: {
                            ...node.node,
                            then: value === "none" ? undefined : value
                        }
                    })}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="No next step (finish workflow)" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">No next step (finish workflow)</SelectItem>
                        {Object.values(state.nodes)
                            .filter(n => ["trigger", "call", "switch", "race"].includes(n.nodeType))
                            .map((workflowNode) => (
                                <SelectItem key={workflowNode.nodeId} value={workflowNode.nodeId}>
                                    {workflowNode.nodeType.charAt(0).toUpperCase() + workflowNode.nodeType.slice(1)}
                                </SelectItem>
                            ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    );
}
