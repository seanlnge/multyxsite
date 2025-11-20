import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/app/components/ui/dialog";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Input } from "~/app/components/ui/input";
import { Badge } from "~/app/components/ui/badge";
import { PlusIcon, Search } from "lucide-react";
import type { FrontendScopeItem } from "./scope";
import { getHTMLElementType } from "./scope";
import { useEditor } from "../../reducer/provider";
import { useState } from "react";
import type { DisplayNodeType, WorkspaceNode } from "../../reducer/types";
import { isDisplayNodeType } from "../../utils";

export function AddFrontendScopeItemsDialog({
    scopeItems,
    isOpen,
    setIsOpen,
    onAddItem
}: {
    scopeItems: FrontendScopeItem[];
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    onAddItem: (item: FrontendScopeItem) => void;
}) {
    const { state } = useEditor();
    const [searchQuery, setSearchQuery] = useState("");

    // Get all display nodes in the current display tab
    // For display tabs, the activeTab is the root display node ID
    const rootDisplayNode = state.nodes[state.activeTab];
    
    // Get all display nodes: the root display node + all its children
    const displayNodeIds: string[] = [];
    if (rootDisplayNode && isDisplayNodeType(rootDisplayNode.nodeType)) {
        displayNodeIds.push(rootDisplayNode.nodeId);
        const displayNode = rootDisplayNode as WorkspaceNode<DisplayNodeType>;
        if("children" in displayNode.node) {
            displayNodeIds.push(...displayNode.node.children);
        }
    }
    
    // Filter nodes that are in the current display tab
    const availableDisplayNodes = displayNodeIds
        .map(id => state.nodes[id])
        .filter(node => node && isDisplayNodeType(node.nodeType))
        .filter(node => node && !scopeItems.some(item => item.uuid === node.nodeId)) as WorkspaceNode<DisplayNodeType>[];

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="max-w-md dark:bg-m-black dark:text-white">
                <DialogHeader>
                    <DialogTitle>Add Display Elements to Scope</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                    {/* Search Bar */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <Input
                            placeholder="Search display elements..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                    
                    {/* Display Nodes List */}
                    <ScrollArea className="h-64">
                        <div className="space-y-2">
                            {availableDisplayNodes.length === 0 ? (
                                <div className="text-sm text-gray-500 dark:text-gray-400 italic text-center py-4">
                                    No other display elements available
                                </div>
                            ) : (
                                availableDisplayNodes
                                    .filter(node => 
                                        node.nodeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                        node.nodeType.toLowerCase().includes(searchQuery.toLowerCase())
                                    )
                                    .map((node) => (
                                        <div
                                            id={node.nodeType == "input" ? "username-scope-item": undefined}
                                            key={node.nodeId}
                                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                                            onClick={() => {
                                                onAddItem({
                                                    name: node.nodeName,
                                                    typeString: getHTMLElementType(node.nodeType),
                                                    uuid: node.nodeId,
                                                    removable: true
                                                });
                                                setIsOpen(false);
                                            }}
                                        >
                                            <div className="flex items-center gap-2">
                                                <Badge 
                                                    variant="default" 
                                                    className="text-xs bg-amber-500/20 text-amber-700 dark:text-amber-300"
                                                >
                                                    {node.nodeType}
                                                </Badge>
                                                <span className="font-medium">{node.nodeName}</span>
                                            </div>
                                            <PlusIcon className="w-4 h-4 text-gray-400" />
                                        </div>
                                    ))
                            )}
                        </div>
                    </ScrollArea>
                </div>
            </DialogContent>
        </Dialog>
    );
}

