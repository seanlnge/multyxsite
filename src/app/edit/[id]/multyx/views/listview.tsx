"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Button } from "~/app/components/ui/button";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import NodeNameEditor from "../../../../components/editor/nodenameeditor";
import { useEditor } from "../reducer/provider";

export default function ListView() {
    const { state, editor } = useEditor();
    
    // Filter nodes based on active tab
    const filteredNodes = Object.values(state.nodes).filter(node => {
        if (state.activeTab === 'basis') {
            return ['client', 'team', 'state', 'signal', 'display', 'function'].includes(node.nodeType);
        } else if (state.activeTab === 'workflow') {
            return ['race', 'switch', 'trigger', 'call'].includes(node.nodeType);
        }
        return true; // Show all nodes if no specific tab
    });
    
    return (
        <ScrollArea className="h-full">
            <div className="flex flex-col gap-2 p-2">
                { filteredNodes.map(node => {
                    const isWorkflowNode = ['race', 'switch', 'trigger', 'call'].includes(node.nodeType);
                    
                    return (
                        <div key={node.nodeId} className="flex flex-row gap-2 p-2 bg-black/10 dark:bg-white/10 rounded-md">
                            <div className="flex flex-col gap-0 w-64">
                                <div onClick={() => {
                                    if (isWorkflowNode) {
                                        // For workflow nodes, add to active workflow instead of opening
                                        const workflowId = state.activeWorkflow;
                                        if (workflowId) {
                                            editor.toggleWorkflowNodeActive(workflowId, node.nodeId);
                                        }
                                    } else {
                                        editor.openNode(node.nodeId);
                                    }
                                }} className="cursor-pointer">
                                    <NodeNameEditor 
                                        nodeId={node.nodeId} 
                                        nodeName={node.nodeName} 
                                    >
                                        <h1 className="truncate hover:underline">
                                            {node.nodeName}
                                        </h1>
                                    </NodeNameEditor>
                                </div>
                                <p className="text-sm text-gray-500 font-medium truncate mt-auto capitalize">
                                    {isWorkflowNode ? 'Workflow Node' : node.nodeType}
                                </p>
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
                    );
                }) }
            </div>
        </ScrollArea>
    );
}