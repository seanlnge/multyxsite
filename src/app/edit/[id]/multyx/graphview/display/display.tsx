"use client";

import { useEditor } from "../../reducer/provider";
import { Button } from "~/app/components/ui/button";
import { isDisplayNodeType } from "../../utils";

export default function DisplayNodeflow() {
    const { state, editor } = useEditor();
    
    // Get the active tab node (the display root node)
    const activeNode = state.nodes[state.activeTab];
    
    if (!activeNode || !isDisplayNodeType(activeNode.nodeType)) {
        return (
            <div className="flex items-center justify-center h-full w-full">
                <p className="text-gray-500">No display nodes found</p>
            </div>
        );
    }
    
    // Get child nodes from the display node
    const childNodeIds = (activeNode.node as any).children || [];
    const childNodes = childNodeIds
        .map((id: string) => state.nodes[id])
        .filter((node: any) => node !== undefined);
    
    return (
        <div className="flex flex-col items-center justify-center h-full w-full gap-4 p-8">
            <div className="text-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">
                    {activeNode.nodeName}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Display Tab</p>
            </div>
            
            <div className="flex flex-col gap-2 w-full max-w-md">
                {childNodes.length === 0 ? (
                    <p className="text-center text-gray-500">No child nodes in this display</p>
                ) : (
                    childNodes.map((node: any) => (
                        <Button
                            key={node.nodeId}
                            variant="outline"
                            className="w-full py-6 text-left justify-start hover:bg-purple-50 dark:hover:bg-purple-900/20"
                            onClick={() => editor.openNode(node.nodeId)}
                        >
                            <div className="flex flex-col items-start">
                                <span className="font-semibold">{node.nodeName}</span>
                                <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                                    {node.nodeType}
                                </span>
                            </div>
                        </Button>
                    ))
                )}
            </div>
        </div>
    );
}

