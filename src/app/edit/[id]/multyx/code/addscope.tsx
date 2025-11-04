import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/app/components/ui/dialog";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Input } from "~/app/components/ui/input";
import { Badge } from "~/app/components/ui/badge";
import { PlusIcon, Search } from "lucide-react";
import type { ScopeItem } from "./scope";
import { isBasisNodeType, MultyxTypeToColor } from "../utils";
import { useEditor } from "../reducer/provider";
import { useState } from "react";
import type { BasisNodeType, WorkspaceNode } from "../reducer/types";

// Helper function to get all codes from a node
function getAllCodes(node: WorkspaceNode) {
    const codes: any[] = [];
    
    if (node.nodeType === "function" && "code" in node.node) {
        codes.push((node.node as any).code);
    } else if (node.nodeType === "state" && "code" in node.node) {
        codes.push((node.node as any).code);
    }
    
    return codes;
}

export function AddScopeItemsDialog({
    scopeItems,
    isOpen,
    setIsOpen
}: {
    scopeItems: ScopeItem[];
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
}) {
    const { state, editor } = useEditor();
    const [searchQuery, setSearchQuery] = useState("");

    const availableNodes = Object.values(state.nodes)
        .filter(node => node.nodeType != "client")
        .filter(node => isBasisNodeType(node.nodeType))
        .filter(node => !scopeItems.some(item => item.uuid == node.nodeId)) as WorkspaceNode<BasisNodeType>[];

    return (<Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-md dark:bg-m-black dark:text-white">
            <DialogHeader>
                <DialogTitle>Add Nodes to Scope</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
                {/* Search Bar */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                        placeholder="Search nodes..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>
                
                {/* Nodes List */}
                <ScrollArea className="h-64">
                    <div className="space-y-2">
                        {availableNodes
                            .filter(node => node.nodeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                node.nodeType.toLowerCase().includes(searchQuery.toLowerCase()))
                            .map((node) => (
                                <div
                                    key={node.nodeId}
                                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                                    onClick={() => {
                                        // Get the current code from the current node
                                        const codes = state.currentNode ? getAllCodes(state.currentNode) : [];
                                        if (codes.length > 0) {
                                            const currentCode = state.codes[codes[0].uuid];
                                            if (currentCode) {
                                                const updatedReferences = [...currentCode.references, node.nodeId];
                                                editor.updateCode(codes[0].uuid, {
                                                    references: updatedReferences
                                                });
                                            }
                                        }
                                        setIsOpen(false);
                                    }}
                                >
                                    <div className="flex items-center gap-2">
                                        <Badge 
                                            variant="default" 
                                            className={`text-xs ${MultyxTypeToColor(node.nodeType, ["bg"])}`}
                                        >
                                            {node.nodeType}
                                        </Badge>
                                        <span className="font-medium">{node.nodeName}</span>
                                    </div>
                                    <PlusIcon className="w-4 h-4 text-gray-400" />
                                </div>
                            ))}
                    </div>
                </ScrollArea>
            </div>
        </DialogContent>
    </Dialog>);
}