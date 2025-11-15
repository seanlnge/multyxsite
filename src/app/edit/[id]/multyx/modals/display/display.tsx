"use client";

import { useState } from "react";
import { GripVertical, ExternalLink } from "lucide-react";
import { Button } from "~/app/components/ui/button";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import BaseDisplayModal from "./base";
import { getNodeInfo } from "../../nodes/nodeInfo";

export default function DisplayModal({ node }: { node: WorkspaceNode<"display"> }) {
    const { state, editor } = useEditor();
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;
    
    // Get child nodes
    const childNodeIds = node.node.children ?? [];
    const childNodes = childNodeIds
        .map((id: string) => state.nodes[id])
        .filter(node => node !== undefined);
    
    // Sort child nodes by their current z-index (from position)
    const sortedChildNodes = [...childNodes].sort((a, b) => {
        const aPos = "position" in a.node ? a.node.position : { zIndex: 0 };
        const bPos = "position" in b.node ? b.node.position : { zIndex: 0 };
        const aZ = aPos.zIndex;
        const bZ = bPos.zIndex;
        return aZ - bZ;
    });
    
    const handleDragStart = (index: number) => {
        setDraggedIndex(index);
    };
    
    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedIndex === null) return;
        
        if (draggedIndex !== index) {
            const newOrder = [...sortedChildNodes];
            const [removed] = newOrder.splice(draggedIndex, 1);
            if (removed) newOrder.splice(index, 0, removed);
            
            // Update order immediately for visual feedback
            const newChildIds = newOrder.map(n => n.nodeId);
            editor.reorderDisplayChildren(node.nodeId, newChildIds);
            setDraggedIndex(index);
        }
    };
    
    const handleDragEnd = () => {
        setDraggedIndex(null);
    };
    
    return (
        <div>
            {/* Child Nodes List */}
            {sortedChildNodes.length > 0 && (
                <div className="p-4 border-b border-m-primary-light/50">
                    <h3 className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Child Nodes</h3>
                    <div className="flex flex-col gap-2">
                        {sortedChildNodes.map((childNode, index) => {
                            const nodeInfo = getNodeInfo(childNode.nodeType);
                            const Icon = nodeInfo?.icon;
                            
                            return (
                                <div
                                    key={childNode.nodeId}
                                    draggable
                                    onDragStart={() => handleDragStart(index)}
                                    onDragOver={(e) => handleDragOver(e, index)}
                                    onDragEnd={handleDragEnd}
                                    className={`flex items-center gap-2 p-2 rounded-md border bg-m-primary-shallow/20 border-m-primary-light/50 cursor-move hover:bg-m-primary-shallow/30 transition-colors ${
                                        draggedIndex === index ? 'opacity-50' : ''
                                    }`}
                                >
                                    <GripVertical className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="w-6 h-6 hover:bg-blue-500/10 flex-shrink-0"
                                        onClick={() => editor.openNode(childNode.nodeId)}
                                    >
                                        <ExternalLink className="w-3 h-3 text-blue-500" />
                                    </Button>
                                    {Icon && <Icon className="w-4 h-4 flex-shrink-0" />}
                                    <span className="text-sm font-medium flex-1 truncate">{childNode.nodeName}</span>
                                    <span className="text-xs text-gray-500 capitalize">{childNode.nodeType}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
            
            {/* Style and Actions using BaseDisplayModal */}
            <BaseDisplayModal
                node={node}
                defaultOpenSections={["style", "actions"]}
            />
        </div>
    );
}
