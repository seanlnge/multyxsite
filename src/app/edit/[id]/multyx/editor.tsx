"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import ListView from "./views/listview";
import GraphView from "./views/graphview/graphview";
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from "~/app/components/ui/resizable";
import CodeEditor from "./code/code";
import { Button } from "~/app/components/ui/button";
import { ChevronDown, ChevronRight, Check, Plus, X, List, Table, Network, EllipsisVertical, BookOpenText } from "lucide-react";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "~/app/components/ui/dialog";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { MultyxTypeToColor } from "./utils";
import { useEditor } from "./reducer/provider";
import ModalOverlay from "./modals/modaloverlay";
import ModalContent from "./modals/modalcontent";
import useWindowDimensions from "~/app/components/hooks/use-window";
import type { WorkspaceTriggerCondition, WorkspaceNode, BasisNodeType, BasisNode } from "./reducer/types";
import { isBasisNode } from "./utils";

// Helper function to format trigger condition as a readable string (node names only)
function formatTriggerCondition(
    condition: WorkspaceTriggerCondition,
    nodes: Record<string, WorkspaceNode>
): string {
    const getNodeName = (uuid: string) => {
        if (uuid === "client") return "Client";
        if (uuid === "multyx") return "Multyx";

        const node = nodes[uuid];
        if(node && "nodeName" in node) return node.nodeName;
        return uuid;
    };

    const formatConditionRecursive = (cond: WorkspaceTriggerCondition): string => {
        const nodeName = getNodeName(cond.uuid);
        let result = nodeName;

        if (cond.and && cond.or) {
            // Both and & or - need parentheses for the or
            result = `${result} and ${formatConditionRecursive(cond.and)}`;
            result = `${result} or (${formatConditionRecursive(cond.or)})`;
        } else if (cond.and) {
            const andPart = formatConditionRecursive(cond.and);
            // Add parentheses if the and part contains "or"
            if (andPart.includes(" or ")) {
                result = `${result} and (${andPart})`;
            } else {
                result = `${result} and ${andPart}`;
            }
        } else if (cond.or) {
            const orPart = formatConditionRecursive(cond.or);
            // Add parentheses if needed
            if (orPart.includes(" and ")) {
                result = `${result} or (${orPart})`;
            } else {
                result = `${result} or ${orPart}`;
            }
        }

        return result;
    };

    return formatConditionRecursive(condition);
}

export function MainEditor() {
    const { state, editor } = useEditor();
    const { toast } = useToast();

    useEffect(() => {
        if(!state.error) return;
        toast({
            title: "Uh oh!",
            description: state.error,
            variant: "destructive",
            duration: 3000
        });
        editor.clear();
    }, [state.error, toast, editor]);

    useEffect(() => {
        if(!state.success) return;
        toast({
            title: "Success!",
            description: state.success,
            className: "bg-green-300",
            duration: 3000
        });
        editor.clear();
    }, [state.success, toast, editor]);

    const handleSave = useCallback(() => {
        if(state.saving) return;
        void editor.saveChanges();
    }, [state.saving, editor]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            const ctrlKey = event.ctrlKey || event.metaKey;
            if (ctrlKey && event.key === 's') {
                event.preventDefault();
                handleSave();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [handleSave]);


    // Create node dialog state
    const [isCreateNodeDialogOpen, setIsCreateNodeDialogOpen] = useState(false);
    const [newNodeName, setNewNodeName] = useState("");
    const [newNodeType, setNewNodeType] = useState<"trigger" | "receiver" | "team" | "state" | "function" | "display" | "signal" | "group">("function");

    const dimensions = useWindowDimensions();
    const width = dimensions?.width ?? 100;

    return (
        <main className="flex-1 flex flex-row bg-m-white dark:bg-m-black dark:text-m-white max-h-[calc(100vh-96px)]">
            <ResizablePanelGroup direction="horizontal" className="w-full h-full bg-m-white/80 dark:bg-m-black/80">
                <ResizablePanel className="h-full flex flex-row">
                    { state.nodeView == "list" && (<ListView />) }
                    { state.nodeView == "graph" && (<GraphView />) }
                </ResizablePanel>

                <ResizableHandle className="opacity-0" />

                <ResizablePanel className="h-full flex flex-row" minSize={Math.round(48 / width * 100)} defaultSize={Math.round(48 / width * 100)}>
                    <div className="ml-auto flex flex-row">
                        <div className="flex flex-col items-center gap-2 w-12 p-2 h-full bg-m-primary-ultralight dark:bg-m-primary-ultradark">
                            {Object.entries(state.nodes).map(([nodeId, node]) => {
                                if(!node || !isBasisNode(node.nodeType)) return null;
                                
                                const sysType = node.nodeType.charAt(0).toUpperCase() + node.nodeType.slice(1);
                                const nodeName = node.nodeName;

                                return (<div key={nodeId} className="group relative">
                                    <Button
                                        size="icon"
                                        className={`text-m-black dark:text-m-white flex flex-col justify-center items-center gap-0 rounded-sm relative border ${MultyxTypeToColor(sysType, ["bg", "border"])} ${state.currentNode?.nodeId === nodeId ? "scale-110" : ""}`}
                                        onClick={() => {
                                            editor.openNode(nodeId);
                                        }}
                                    >
                                        {nodeName.split(" ").slice(0, 2).map((word: string, i: number) =>
                                            <span key={i} className="text-xs">{word.length > 6 ? word.slice(0, 5) + "-" : word}</span>
                                        )}
                                    </Button>
                                    <div className="absolute top-0 right-0">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="hidden group-hover:flex absolute -top-2 -right-2 p-1 w-4 h-4 rounded-full bg-red-500/80 hover:bg-red-600/90 text-white z-10"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            editor.closeNode(nodeId);
                                        }}
                                        tabIndex={-1}
                                    >
                                        <X />
                                    </Button>
                                    </div>
                                </div>);
                            })}

                            <div className="mt-auto flex flex-col items-center gap-2 w-12 p-2 border-l border-m-primary/50">
                                <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30" onClick={() => setIsCreateNodeDialogOpen(true)}>
                                    <Plus className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30" onClick={() => editor.setNodeView("list")}>
                                    <List className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30" onClick={() => editor.setNodeView("graph")}>
                                    <Network className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                    <div className="h-full flex flex-col bg-m-primary/50 w-full overflow-hidden">
                        {/* Node Info Bar - Above content */}
                        {state.currentNode && (
                            <div className="w-full px-4 py-2 bg-gradient-to-r from-m-primary/40 to-m-primary/60 dark:from-m-primary-black/40 dark:to-m-primary-black/60 border-b border-purple-200/50 dark:border-purple-900/50 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div 
                                        className="cursor-pointer hover:scale-105 transition-transform"
                                        onClick={() => editor.toggleModal(true)}
                                    >
                                        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 hover:text-purple-600 dark:hover:text-purple-400">
                                            {"nodeName" in state.currentNode ? state.currentNode.nodeName : "Untitled"}
                                        </h3>
                                    </div>
                                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${MultyxTypeToColor(state.currentNode.nodeType.charAt(0).toUpperCase() + state.currentNode.nodeType.slice(1), ["bg", "text"])}`}>
                                        {state.currentNode.nodeType}
                                    </span>
                                    {state.currentNode.nodeType === "function" && (
                                        <span className="text-xs text-slate-600 dark:text-slate-400">
                                            {(state.currentNode as any).node.parameters?.length || 0} params
                                        </span>
                                    )}
                                    {state.currentNode.nodeType === "state" && (
                                        <span className="text-xs text-slate-600 dark:text-slate-400">
                                            {(state.currentNode as any).node.perClient ? "Per Client" : "Global"}
                                        </span>
                                    )}
                                    {state.currentNode.nodeType === "trigger" && (
                                        <span className="text-xs text-slate-600 dark:text-slate-400">
                                            {formatTriggerCondition((state.currentNode as any).node.condition, state.nodes)}
                                        </span>
                                    )}
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-xs text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/50"
                                    onClick={() => editor.toggleModal(true)}
                                >
                                    <BookOpenText className="w-4 h-4" />
                                </Button>
                            </div>
                        )}
                        
                        <div className="flex-1 min-h-0 bg-m-white dark:bg-slate-900 overflow-hidden">
                            {state.currentNode ? (
                                (state.currentNode.nodeType === "function" || state.currentNode.nodeType === "state" || state.currentNode.nodeType === "script") ? (
                                    <CodeEditor />
                                ) : (
                                    <ScrollArea className="h-full w-full">
                                        <ModalContent node={state.currentNode} />
                                    </ScrollArea>
                                )
                            ) : (
                                <div className="flex-1 flex items-center h-full justify-center bg-gradient-to-br from-purple-50/30 to-white dark:from-purple-950/10 dark:to-slate-800">
                                    <div className="text-center p-8">
                                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4">
                                            Welcome to Multyx Editor
                                        </h2>
                                        <p className="text-slate-600 dark:text-slate-400 mb-6">
                                            Select a node from the left panel to start editing, or create a new node to get started.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Workflow Tabs */}
                        <div className="flex-shrink-0 border-t border-m-primary-light/50 bg-m-primary/50">
                            <div className="flex items-center gap-2 p-2">
                                {/* Workflow Selector */}
                                <Select 
                                    value={state.activeWorkflow ?? ""} 
                                    onValueChange={(value: string) => editor.setActiveWorkflow(value)}
                                >
                                    <SelectTrigger className="w-48">
                                        <SelectValue placeholder="Select workflow" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {Object.values(state.workflows).map((workflow) => (
                                            <SelectItem key={workflow.initiatorId} value={workflow.initiatorId}>
                                                {workflow.initiatorName}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                {/* Active Workflow Nodes */}
                                <ScrollArea className="flex-1">
                                    <div className="flex gap-1">
                                        {state.activeWorkflow && state.workflows[state.activeWorkflow] && 
                                            Array.from(state.workflows[state.activeWorkflow]!.activeWorkflowNodes).map((nodeId: string) => {
                                                const node = state.nodes[nodeId];
                                                if (!node) return null;
                                                
                                                return (
                                                    <div
                                                        key={nodeId}
                                                        className="flex items-center gap-1 px-3 py-1 bg-m-primary rounded-sm text-white text-sm"
                                                    >
                                                        <span>{node.nodeName}</span>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-4 w-4 text-white hover:bg-m-primary-black/70"
                                                            onClick={() => editor.toggleWorkflowNodeActive(state.activeWorkflow!, nodeId)}
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </Button>
                                                    </div>
                                                );
                                            })
                                        }
                                    </div>
                                    <ScrollBar orientation="horizontal" className="h-1 mt-1" />
                                </ScrollArea>
                            </div>
                        </div>
                    </div>
                </ResizablePanel>
            </ResizablePanelGroup>
            
            {/* Create Node Dialog */}
            <Dialog open={isCreateNodeDialogOpen} onOpenChange={setIsCreateNodeDialogOpen}>
                <DialogContent className="sm:max-w-[425px] dark:bg-m-black dark:text-m-white">
                    <DialogHeader>
                        <DialogTitle>Create New Node</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <div className="text-sm font-medium">Node Name</div>
                            <Input
                                placeholder="Enter node name..."
                                value={newNodeName}
                                onChange={(e) => setNewNodeName(e.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <div className="text-sm font-medium">Node Type</div>
                            <Select value={newNodeType} onValueChange={(value) => setNewNodeType(value as "trigger" | "receiver" | "team" | "state" | "function" | "display" | "signal" | "group")}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="dark:bg-m-black dark:text-m-white">
                                    <SelectItem value="function">Function</SelectItem>
                                    <SelectItem value="team">Team</SelectItem>
                                    <SelectItem value="state">State</SelectItem>
                                    <SelectItem value="display">Display</SelectItem>
                                    <SelectItem value="signal">Signal</SelectItem>
                                    <SelectItem value="trigger">Trigger</SelectItem>
                                    <SelectItem value="receiver">Receiver</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" className="dark:bg-m-black dark:text-m-white" onClick={() => setIsCreateNodeDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button 
                            className="bg-m-accent hover:dark:bg-m-accent-dark text-m-black"
                            onClick={() => {
                                if (newNodeName.trim()) {
                                    // Check if it's a workflow initiator
                                    if (newNodeType === "trigger" || newNodeType === "receiver") {
                                        editor.createWorkflowInitiator(newNodeType, newNodeName.trim());
                                    } else {
                                        editor.createBasisNode(newNodeType as BasisNodeType, newNodeName.trim());
                                    }
                                    setIsCreateNodeDialogOpen(false);
                                    setNewNodeName("");
                                    setNewNodeType("function");
                                }
                            }}
                            disabled={!newNodeName.trim()}
                        >
                            Create Node
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            
            {/* Modal Overlay with Documentation */}
            {state.modalOpen && state.currentNode && (
                <ModalOverlay 
                    node={state.currentNode}
                    onClose={() => editor.toggleModal(false)}
                />
            )}
        </main>
    );
}