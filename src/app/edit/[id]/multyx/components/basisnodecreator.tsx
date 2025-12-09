"use client";

import { useState } from "react";
import { Button } from "~/app/components/ui/button";
import { useEditor } from "../reducer/provider";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "~/app/components/ui/dialog";
import { Input } from "~/app/components/ui/input";
import { 
    NODE_INFO, 
    getNodeInfo,
    getNodeBgColor,
    getNodeBorderColor
} from "../nodes/nodeInfo";
import type { BasisNodeType } from "../reducer/types";
import { useTutorialContext } from "../tutorial/provider";

type CreatableNodeType = BasisNodeType | "trigger" | "receiver" | "display";

export default function BasisNodeCreator() {
    const { state, editor } = useEditor();
    const { addTutorialEnforcement, onMovePrevious } = useTutorialContext();
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [selectedNodeType, setSelectedNodeType] = useState<CreatableNodeType | null>(null);
    const [nodeName, setNodeName] = useState("");
    
    const handleNodeTypeClick = (nodeType: CreatableNodeType) => {
        setSelectedNodeType(nodeType);
        setIsCreateDialogOpen(true);
    };
    
    const handleCreate = () => {
        if (!selectedNodeType || !nodeName.trim()) return;
        
        if (selectedNodeType === "trigger" || selectedNodeType === "receiver") {
            const groupId = state.tabs?.[state.activeTab]?.type === "workflowGroup"
                ? state.activeTab
                : undefined;
            editor.createWorkflowInitiator(selectedNodeType, nodeName.trim(), groupId);
        } else if (selectedNodeType === "display") {
            editor.createDisplayNode("display", nodeName.trim());
        } else {
            editor.createBasisNode(selectedNodeType, nodeName.trim());
        }
        
        setIsCreateDialogOpen(false);
        setNodeName("");
        setSelectedNodeType(null);
    };
    
    const handleClose = () => {
        setIsCreateDialogOpen(false);
        setNodeName("");
        setSelectedNodeType(null);
    };
    
    // Basis node types
    const basisNodeTypes: BasisNodeType[] = ["function", "team", "state"];
    
    // Workflow initiator types
    const workflowInitiatorTypes: ("trigger" | "receiver")[] = ["trigger", "receiver"];

    addTutorialEnforcement("create-trigger-node", () => {
        return isCreateDialogOpen;
    }, [isCreateDialogOpen]);
    
    onMovePrevious("create-trigger-node", () => {
        setIsCreateDialogOpen(false);
    });
    
    return (
        <>
            <ScrollArea className="w-12 h-full">
                <div className="flex flex-col items-center gap-2 p-1">
                    {/* Basis Node Types */}
                    <div className="space-y-2">
                        {basisNodeTypes.map((nodeType) => {
                            const nodeInfo = getNodeInfo(nodeType);
                            const Icon = nodeInfo.icon;
                            
                            return (
                                <Button
                                    key={nodeType}
                                    size="icon"
                                    className={`w-10 h-10 text-m-black dark:text-m-white flex flex-col justify-center items-center gap-0 rounded-sm relative border ${getNodeBgColor(nodeType)} ${getNodeBorderColor(nodeType)} hover:scale-105 transition-transform`}
                                    onClick={() => handleNodeTypeClick(nodeType)}
                                >
                                    <Icon className="w-5 h-5" />
                                </Button>
                            );
                        })}
                    </div>
                    
                    {/* Separator */}
                    <div className="border-t border-m-primary/50 my-2 w-full" />
                    
                    {/* Workflow Initiator Types */}
                    <div className="space-y-2">
                        {workflowInitiatorTypes.map((nodeType) => {
                            const nodeInfo = NODE_INFO[nodeType];
                            const Icon = nodeInfo.icon;
                            
                            return (
                                <Button
                                    id={nodeType === "trigger" ? "trigger-node-button" : "receiver-node-button"}
                                    key={nodeType}
                                    size="icon"
                                    className={`w-10 h-10 text-m-black dark:text-m-white flex flex-col justify-center items-center gap-0 rounded-sm relative border ${nodeInfo.bgColor} ${nodeInfo.borderColor} hover:scale-105 transition-transform`}
                                    onClick={() => handleNodeTypeClick(nodeType)}
                                >
                                    <Icon className="w-5 h-5" />
                                </Button>
                            );
                        })}
                    </div>
                    
                    {/* Separator */}
                    <div className="border-t border-m-primary/50 my-2 w-full" />
                    
                    {/* Display Node Type */}
                    <div className="space-y-2">
                        {(() => {
                            const nodeInfo = NODE_INFO.display;
                            const Icon = nodeInfo.icon;
                            
                            return (
                                <Button
                                    key="display"
                                    size="icon"
                                    className={`w-10 h-10 text-m-black dark:text-m-white flex flex-col justify-center items-center gap-0 rounded-sm relative border ${nodeInfo.bgColor} ${nodeInfo.borderColor} hover:scale-105 transition-transform`}
                                    onClick={() => handleNodeTypeClick("display")}
                                >
                                    <Icon className="w-5 h-5" />
                                </Button>
                            );
                        })()}
                    </div>
                </div>
                <ScrollBar orientation="vertical" className="w-1" />
            </ScrollArea>
            
            {/* Create Node Dialog */}
            <Dialog open={isCreateDialogOpen} onOpenChange={(open) => !open && handleClose()}>
                <DialogContent id="create-node-dialog" className="sm:max-w-[425px] dark:bg-m-black dark:text-m-white">
                    <DialogHeader>
                        <DialogTitle>
                            Create New {selectedNodeType ? NODE_INFO[selectedNodeType]?.label ?? selectedNodeType : "Node"}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <div className="text-sm font-medium">Node Name</div>
                            <Input
                                id="create-node-name-input"
                                placeholder="Enter node name..."
                                value={nodeName}
                                onChange={(e) => setNodeName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && nodeName.trim()) {
                                        handleCreate();
                                    }
                                }}
                            />
                        </div>
                        {selectedNodeType && (
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                                {NODE_INFO[selectedNodeType]?.shortDescription}
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" className="dark:bg-m-black dark:text-m-white" onClick={handleClose}>
                            Cancel
                        </Button>
                        <Button
                            id="create-node-button"
                            className="bg-m-accent hover:dark:bg-m-accent-dark text-m-black"
                            onClick={handleCreate}
                            disabled={!nodeName.trim()}
                        >
                            Create Node
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

