import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/app/components/ui/dialog";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Input } from "~/app/components/ui/input";
import { Badge } from "~/app/components/ui/badge";
import { PlusIcon, Search } from "lucide-react";
import type { ScopeItem } from "./scope";
import { isBasisNodeType, MultyxTypeToColor, variableName } from "../utils";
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
    setIsOpen,
    onAddItem
}: {
    scopeItems: ScopeItem[];
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    onAddItem: (item: ScopeItem) => void;
}) {
    const { state } = useEditor();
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
                                        // Create appropriate scope items based on node type
                                        const items: ScopeItem[] = [];
                                        
                                        if (node.nodeType === "team") {
                                            const clientUuid = Object.values(state.nodes).find(n => n?.nodeType === 'client')?.nodeId ?? '';
                                            items.push({
                                                name: variableName(node.nodeName, true),
                                                typeString: "Team",
                                                colorString: MultyxTypeToColor("Team", ["text"]),
                                                uuid: node.nodeId
                                            });
                                            items.push({
                                                name: variableName(node.nodeName, true) + "Clients",
                                                typeString: "Client[]",
                                                colorString: MultyxTypeToColor("Client", ["text"]),
                                                uuid: clientUuid
                                            });
                                        } else if (node.nodeType === "client") {
                                            items.push({
                                                name: variableName(node.nodeName, true),
                                                typeString: "Client",
                                                colorString: MultyxTypeToColor("Client", ["text"]),
                                                uuid: node.nodeId
                                            });
                                        } else if (node.nodeType === "state") {
                                            items.push({
                                                name: variableName(node.nodeName, true),
                                                typeString: "State",
                                                colorString: MultyxTypeToColor("State", ["text"]),
                                                uuid: node.nodeId
                                            });
                                        } else if (node.nodeType === "function") {
                                            items.push({
                                                name: variableName(node.nodeName, true),
                                                typeString: "Function",
                                                colorString: MultyxTypeToColor("Function", ["text"]),
                                                uuid: node.nodeId
                                            });
                                        } else if (node.nodeType === "signal") {
                                            items.push({
                                                name: variableName(node.nodeName, true),
                                                typeString: "Signal",
                                                colorString: MultyxTypeToColor("Signal", ["text"]),
                                                uuid: node.nodeId
                                            });
                                        } else if (node.nodeType === "display") {
                                            items.push({
                                                name: variableName(node.nodeName, true),
                                                typeString: "Display",
                                                colorString: MultyxTypeToColor("Display", ["text"]),
                                                uuid: node.nodeId
                                            });
                                        }
                                        
                                        // Call onAddItem for each item
                                        items.forEach(item => onAddItem(item));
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