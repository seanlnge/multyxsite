"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import ListView from "./views/listview";
import GraphView from "./views/graphview/graphview";
import TableView from "./views/tableview";
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from "~/app/components/ui/resizable";
import CodeEditor from "./code/code";
import { Tabs, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import { Button } from "~/app/components/ui/button";
import { ChevronDown, ChevronRight, Check, Plus, X, List, Table, Network, EllipsisVertical } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "~/app/components/ui/hover-card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "~/app/components/ui/dialog";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { getAllCodes, MultyxTypeToColor } from "./utils";
import { useEditor } from "./reducer/provider";
import ModalOverlay from "./modals/modaloverlay";
import useWindowDimensions from "~/app/components/hooks/use-window";
import type { WorkspaceTriggerCondition, WorkspaceNode, NodeType } from "./reducer/types";

// Helper function to format trigger condition as a readable string (node names only)
function formatTriggerCondition(
    condition: WorkspaceTriggerCondition,
    nodes: Record<string, WorkspaceNode>
): string {
    const getNodeName = (uuid: string) => {
        if (uuid === "client") return "Client";
        if (uuid === "multyx") return "Multyx";
        return nodes[uuid]?.nodeName ?? uuid;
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


    // Update the active unpersisted code when the current node changes
    const [unpersistedOpen, setUnpersistedOpen] = useState(false);
    const [activeUnpersistedCode, setActiveUnpersistedCode] = useState<string | null>(null);
    
    // Create node dialog state
    const [isCreateNodeDialogOpen, setIsCreateNodeDialogOpen] = useState(false);
    const [newNodeName, setNewNodeName] = useState("");
    const [newNodeType, setNewNodeType] = useState<"trigger" | "team" | "state" | "function" | "display" | "signal" | "group">("function");

    // Open the first unpersisted code when the current node changes
    useEffect(() => {
        if(!state.currentNode) return;
        const allCodes = getAllCodes(state.currentNode);
        if(allCodes.length === 0) return;
        
        setActiveUnpersistedCode(allCodes[0]?.uuid ?? null);
        editor.openCode(allCodes[0]?.uuid ?? "");
    }, [state.currentNode, editor]);

    // Open the first unpersisted code when the current code changes
    useEffect(() => {
        if(!state.currentCode) return;
        if(state.currentCode.persistent) return;
        setActiveUnpersistedCode(state.currentCode.uuid);
    }, [state.currentCode]);

    const dimensions = useWindowDimensions();
    const width = dimensions?.width ?? 100;

    return (
        <main className="flex-1 flex flex-row bg-m-white dark:bg-m-black dark:text-m-white max-h-[calc(100vh-96px)]">
            <ResizablePanelGroup direction="horizontal" className="w-full h-full bg-m-white/80 dark:bg-m-black/80">
                <ResizablePanel className="h-full flex flex-row">
                    { state.nodeView == "list" && (<ListView />) }
                    { state.nodeView == "graph" && (<GraphView />) }
                    { state.nodeView == "table" && (<TableView />) }
                </ResizablePanel>

                <ResizableHandle className="opacity-0" />

                <ResizablePanel className="h-full flex flex-row" minSize={Math.round(48 / width * 100)} defaultSize={Math.round(48 / width * 100)}>
                    <div className="ml-auto flex flex-row">
                        <div className="flex flex-col items-center gap-2 w-12 p-2 h-full bg-m-primary-ultralight dark:bg-m-primary-ultradark">
                            
                            {Array.from(state.openNodes).map((nodeId) => {
                                const nodeType = state.nodes[nodeId]?.nodeType ?? "function";
                                const sysType = nodeType.charAt(0).toUpperCase() + nodeType.slice(1);
                                
                                return (<div key={nodeId} className="group relative">
                                    <Button
                                        size="icon"
                                        className={`text-m-black dark:text-m-white flex flex-col justify-center items-center gap-0 rounded-sm relative border ${MultyxTypeToColor(sysType, ["bg", "border"])} ${state.currentNode?.nodeId === nodeId ? "scale-110" : ""}`}
                                        onClick={() => {
                                            editor.openNode(nodeId);
                                        }}
                                    >
                                        {state.nodes[nodeId]?.nodeName.split(" ").slice(0, 2).map((word, i) =>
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
                                <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30" onClick={() => editor.setNodeView("table")}>
                                    <Table className="w-4 h-4" />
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
                                            {state.currentNode.nodeName}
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
                                    <EllipsisVertical />
                                </Button>
                            </div>
                        )}
                        
                        <div className="flex-1 min-h-0">
                            <CodeEditor />
                        </div>

                        <Tabs 
                            value={Array.from(state.openCodes).find(uuid => state.codes[uuid] === state.currentCode) ?? ""} 
                            onValueChange={(value) => editor.openCode(value)}
                            className="flex-shrink-0"
                        >
                            <TabsList className="w-full justify-start rounded-none bg-transparent flex flex-row gap-2 h-auto border-t border-m-primary-light/50 overflow-hidden">
                                <div className="p-1 flex flex-row gap-2 items-center border-r border-gray-500">
                                    <TabsTrigger value={activeUnpersistedCode ?? ""} className="m-0 flex items-center h-6 w-32 gap-2 px-4 border border-m-primary rounded-sm bg-m-primary/35 data-[state=active]:bg-m-primary">
                                        <span className="text-white font-medium">{state.codes[activeUnpersistedCode ?? ""]?.codeName}</span>
                                    </TabsTrigger>

                                    <Popover open={unpersistedOpen} onOpenChange={setUnpersistedOpen}>
                                        <PopoverTrigger asChild>
                                            <span className="flex flex-row items-center justify-between gap-1 rounded-sm hover:bg-m-primary-white/20 p-1">
                                                <ChevronDown className="w-4 h-4" />
                                            </span>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-48 p-0" align="start">
                                            <ScrollArea>
                                                <div className="p-1 max-h-64 h-min">
                                                    {state.currentNode && getAllCodes(state.currentNode).map(({ uuid }) => (
                                                        <div
                                                            key={uuid}
                                                            className={`flex items-center justify-between p-2 rounded-sm cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 ${
                                                                uuid === activeUnpersistedCode ? "bg-blue-50 dark:bg-blue-900/20" : ""
                                                            }`}
                                                            onClick={() => {
                                                                setActiveUnpersistedCode(uuid);
                                                                editor.openCode(uuid);
                                                                setUnpersistedOpen(false);
                                                            }}
                                                        >
                                                            <span className="text-sm">{state.codes[uuid]?.codeName}</span>
                                                            {uuid === activeUnpersistedCode && <Check className="w-4 h-4 text-blue-600" />}
                                                        </div>
                                                    ))}
                                                    <ScrollBar orientation="vertical" className="h-1 mt-1" />
                                                </div>
                                            </ScrollArea>
                                        </PopoverContent>
                                    </Popover>

                                    { (activeUnpersistedCode == state.currentCode?.uuid && !state.codes[activeUnpersistedCode ?? ""]?.persistent) && (
                                        <HoverCard>
                                            <HoverCardTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-6 text-m-white" onClick={() => editor.persist(activeUnpersistedCode ?? "")}>
                                                    {state.codes[activeUnpersistedCode ?? ""]?.persistent ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                                </Button>
                                            </HoverCardTrigger>
                                            <HoverCardContent className="w-min px-1 py-0">
                                                <p className="text-nowrap text-sm">Keep code open after closing node</p>
                                            </HoverCardContent>
                                        </HoverCard>
                                    )}
                                </div>

                                <ScrollArea className="ml-auto min-w-0">
                                    <div className="p-1 flex flex-row gap-1">
                                    {Array.from(state.openCodes).filter(uuid => state.codes[uuid]?.persistent ?? false).map((codeUuid) => {
                                        const node = state.nodes[state.codes[codeUuid]!.fromNode];
                                        return (
                                            <TabsTrigger 
                                                key={codeUuid} 
                                                value={codeUuid}
                                                className="m-0 flex items-center justify-center h-6 w-44 px-4 border border-m-primary rounded-sm bg-m-primary/35 text-gray-500 data-[state=active]:text-m-white data-[state=active]:bg-m-primary"
                                            >
                                                <span className="text-sm font-header">
                                                    {node?.nodeName ? node.nodeName.length > 10 ? node.nodeName.slice(0, 7) + "..." : node.nodeName : "Untitled"}
                                                </span>
                                                <ChevronRight className="size-3" />
                                                <span className="text-sm font-header text-m-accent">
                                                    {state.codes[codeUuid] ? (state.codes[codeUuid]?.codeName.length > 12 ? state.codes[codeUuid]?.codeName.slice(0, 9) + "..." : state.codes[codeUuid]?.codeName) : "Untitled"}
                                                </span>
                                                <div className="w-4 h-4 ml-auto flex items-center justify-center text-m-white hover:text-m-primary hover:bg-m-primary-black/70 rounded-sm" onClick={() => editor.persist(codeUuid)}>
                                                    <X className="w-3 h-3" />
                                                </div>
                                            </TabsTrigger>
                                            );
                                        })}
                                    </div>
                                    <ScrollBar orientation="horizontal" className="h-1 mt-1" />
                                </ScrollArea>
                            </TabsList>
                        </Tabs>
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
                            <Select value={newNodeType} onValueChange={(value) => setNewNodeType(value as "trigger" | "team" | "state" | "function" | "display" | "signal" | "group")}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="dark:bg-m-black dark:text-m-white">
                                    <SelectItem value="function">Function</SelectItem>
                                    <SelectItem value="team">Team</SelectItem>
                                    <SelectItem value="state">State</SelectItem>
                                    <SelectItem value="trigger">Trigger</SelectItem>
                                    <SelectItem value="display">Display</SelectItem>
                                    <SelectItem value="signal">Signal</SelectItem>
                                    <SelectItem value="race">Race</SelectItem>
                                    <SelectItem value="switch">Switch</SelectItem>
                                    <SelectItem value="call">Call</SelectItem>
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
                                    editor.createNode(newNodeType as Exclude<NodeType, "client">, newNodeName.trim());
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