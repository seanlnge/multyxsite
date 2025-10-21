"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Button } from "~/app/components/ui/button";
import NodeNameEditor from "../../../../components/editor/nodenameeditor";
import { useEditor } from "../reducer/provider";

export default function TableView() {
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
        <div className="h-full p-4">
            <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-700">
                            <th className="text-left p-2 font-medium">Name</th>
                            <th className="text-left p-2 font-medium">Type</th>
                            <th className="text-left p-2 font-medium">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredNodes.map(node => {
                            const isWorkflowNode = ['race', 'switch', 'trigger', 'call'].includes(node.nodeType);
                            
                            return (
                                <tr key={node.nodeId} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800">
                                    <td className="p-2">
                                        {isWorkflowNode ? (
                                            <span className="font-medium">
                                                {node.nodeType.charAt(0).toUpperCase() + node.nodeType.slice(1)}
                                            </span>
                                        ) : (
                                            <NodeNameEditor 
                                                nodeId={node.nodeId} 
                                                nodeName={node.nodeName} 
                                            >
                                                <span className="font-medium hover:underline cursor-pointer">
                                                    {node.nodeName}
                                                </span>
                                            </NodeNameEditor>
                                        )}
                                    </td>
                                    <td className="p-2 text-sm text-gray-600 dark:text-gray-400 capitalize">
                                        {isWorkflowNode ? 'Workflow Node' : node.nodeType}
                                    </td>
                                    <td className="p-2">
                                        <div className="flex gap-2">
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                onClick={() => editor.openNode(node.nodeId)}
                                                className="h-8 w-8 p-0"
                                            >
                                                <Pencil className="w-4 h-4" />
                                            </Button>
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                onClick={() => editor.delete(node.nodeId)}
                                                className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}