import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/app/components/ui/dialog";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Input } from "~/app/components/ui/input";
import { Badge } from "~/app/components/ui/badge";
import { PlusIcon, Search } from "lucide-react";
import { ScopeItem } from "./scope";
import { MultyxTypeToColor, variableName } from "../utils";
import { useEditor } from "../reducer/provider";

import { useState } from "react";

export function AddScopeItemsDialog({
    scopeItems,
    setScopeItems,
    isOpen,
    setIsOpen
}: {
    scopeItems: ScopeItem[];
    setScopeItems: (scopeItems: ScopeItem[]) => void;
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
}) {
    const { state, editor } = useEditor();
    const [searchQuery, setSearchQuery] = useState("");

    const handleAddNode = (nodeId: string) => {
        const node = state.nodes[nodeId];
        if(!node) return;

        // Add the node to scope items
        const newScopeItem: ScopeItem = {
            name: variableName(node.nodeName),
            typeString: node.nodeType,
            colorString: MultyxTypeToColor(node.nodeType, ["text"]),
            uuid: node.nodeId
        };

        setScopeItems([...scopeItems, newScopeItem]);

        // Add the node reference to the code object
        if (state.currentCode) {
            editor.addCodeReference(state.currentCode.uuid, node.nodeId);
        }
    }

    return (<Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-md dark:bg-m-black/70 dark:text-white">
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
                        {Object.values(state.nodes)
                            .filter(node => 
                                node.nodeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                node.nodeType.toLowerCase().includes(searchQuery.toLowerCase())
                            )
                            .map((node) => (
                                <div
                                    key={node.nodeId}
                                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                                    onClick={() => {
                                        // Add the node to scope items
                                        const newScopeItem: ScopeItem = {
                                            name: variableName(node.nodeName),
                                            typeString: node.nodeType,
                                            colorString: MultyxTypeToColor(node.nodeType, ["text"]),
                                            uuid: node.nodeId
                                        };
                                        setScopeItems([...scopeItems, newScopeItem]);
                                        
                                        // Add the node reference to the code object
                                        if (state.currentCode) {
                                            editor.addCodeReference(state.currentCode.uuid, node.nodeId);
                                        }
                                        
                                        setSearchQuery("");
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