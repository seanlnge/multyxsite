"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
    DropdownMenu, 
    DropdownMenuContent, 
    DropdownMenuItem, 
    DropdownMenuSeparator, 
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Edit, Trash2, Link, Unlink, MoreHorizontal } from "lucide-react";
import { useEditor } from "../../../reducer/provider";
import { isWorkflowNode } from "../../../utils";

interface ContextMenuProps {
    nodeId: string;
    children: React.ReactNode;
}

export function ContextMenu({ nodeId, children }: ContextMenuProps) {
    const { state, editor } = useEditor();
    const [open, setOpen] = useState(false);
    
    const node = state.nodes[nodeId];
    if (!node) return <>{children}</>;
    
    // Get available target nodes (workflow nodes in lower layers)
    const getAvailableTargets = () => {
        return Object.values(state.nodes).filter(n => 
            isWorkflowNode(n.nodeType) && n.nodeId !== nodeId
        );
    };
    
    const availableTargets = getAvailableTargets();
    
    const handleConnect = (targetNodeId: string) => {
        editor.updateNodeConnection(nodeId, targetNodeId);
        setOpen(false);
    };
    
    const handleDisconnect = () => {
        editor.updateNodeConnection(nodeId, undefined);
        setOpen(false);
    };
    
    const handleEdit = () => {
        editor.openNode(nodeId);
        setOpen(false);
    };
    
    const handleDelete = () => {
        editor.delete(nodeId);
        setOpen(false);
    };
    
    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger asChild>
                {children}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={handleEdit}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Node
                </DropdownMenuItem>
                
                <DropdownMenuSeparator />
                
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <Link className="w-4 h-4 mr-2" />
                        Connect To...
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                        {availableTargets.map(targetNode => (
                            <DropdownMenuItem 
                                key={targetNode.nodeId}
                                onClick={() => handleConnect(targetNode.nodeId)}
                            >
                                {targetNode.nodeName}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuSubContent>
                </DropdownMenuSub>
                
                <DropdownMenuItem onClick={handleDisconnect}>
                    <Unlink className="w-4 h-4 mr-2" />
                    Disconnect
                </DropdownMenuItem>
                
                <DropdownMenuSeparator />
                
                <DropdownMenuItem 
                    onClick={handleDelete}
                    className="text-red-600 focus:text-red-600"
                >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Node
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
