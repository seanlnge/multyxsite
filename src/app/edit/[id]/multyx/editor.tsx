"use client";

import { type Workspace, type WorkspaceNode } from "~/server/db/schema";
import { useEffect, useReducer, useCallback, useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import ListView from "./views/listview";
import GraphView from "./views/graphview";
import TableView from "./views/tableview";
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from "~/app/components/ui/resizable";
import CodeEditor from "./code";
import Modal from "./modals/modal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import { type WorkspaceFunction, type WorkspaceInteractive } from "~/lib/templates";
import { type WorkspaceTrigger } from "~/lib/templates";
import { Button } from "~/app/components/ui/button";
import { ChevronDown, ChevronRight, Check, Plus, X, List, Table, Network } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "~/app/components/ui/hover-card";
import useWindowDimensions from "~/app/components/hooks/use-window";
import { getAllCodes } from "./utils";
import { useEditorState } from "./reducer/useeditor";
import { WorkspaceCode } from "./reducer/types";

export function MainEditor({ workspace, codes }: { workspace: Workspace, codes: Record<string, string> }) {
    if(!workspace.nodes) return null;
    const { toast } = useToast();

    const parsedNodes = workspace.nodes.reduce((acc, node) => {
        acc[node.nodeId] = node;
        return acc;
    }, {} as Record<string, WorkspaceNode>);

    const parsedCodes = Object.entries(codes).reduce((acc, [uuid, url]) => {
        const fromNode = Object.keys(parsedNodes).find(nodeId => getAllCodes(parsedNodes[nodeId]!).some(x => x.codeUuid == uuid)) ?? "";
        const codeName = getAllCodes(parsedNodes[fromNode]!).find(x => x.codeUuid == uuid)?.codeName ?? "Untitled";
        
        acc[uuid] = {
            code: null,
            initialCode: null,
            url: url,
            uuid: uuid,
            fromNode: fromNode,
            persistent: false,
            codeName: codeName
        };
        return acc;
    }, {} as Record<string, WorkspaceCode>);

    const { state, editor } = useEditorState(parsedNodes, parsedCodes, workspace.gameId);

    useEffect(() => {
        if(!state.error) return;
        toast({
            title: "Uh oh!",
            description: state.error,
            variant: "destructive",
            onOpenChange: (open) => { if(!open) editor.clear() }
        });
    }, [state.error]);

    useEffect(() => {
        if(!state.success) return;
        toast({
            title: "Success!",
            description: state.success,
            className: "bg-green-300",
            onOpenChange: (open) => { if(!open) editor.clear() }
        });
    }, [state.success]);

    // Update the active unpersisted code when the current node changes
    const [unpersistedOpen, setUnpersistedOpen] = useState(false);
    const [activeUnpersistedCode, setActiveUnpersistedCode] = useState<string | null>(null);

    useEffect(() => {
        if(!state.currentNode) return;
        const allCodes = getAllCodes(state.currentNode);
        setActiveUnpersistedCode(allCodes[0]?.codeUuid ?? null);
        editor.openCode(allCodes[0]?.codeUuid ?? "");
    }, [state.currentNode]);

    useEffect(() => {
        if(!state.currentCode) return;
        if(state.currentCode.persistent) return;
        setActiveUnpersistedCode(state.currentCode.uuid);
    }, [state.currentCode]);
    
    const { width } = useWindowDimensions();

    return (
        <main className="flex-1 flex flex-row bg-m-white dark:bg-m-black dark:text-m-white h-[calc(100vh-96px)]">
            <ResizablePanelGroup direction="horizontal" className="w-full h-full bg-m-white/80 dark:bg-m-black/80">
                <ResizablePanel className="h-full flex flex-row">
                    { state.nodeView == "list" && (<ListView state={state} editor={editor} />) }
                    { state.nodeView == "graph" && (<GraphView state={state} editor={editor} />) }
                    { state.nodeView == "table" && (<TableView state={state} editor={editor} />) }
                </ResizablePanel>

                <ResizableHandle />

                <ResizablePanel className="h-full flex flex-row" minSize={Math.round((state.modalClosed ? 48 : 432) / width * 100)} defaultSize={25}>
                    <div className="ml-auto flex flex-row">
                        <div className="flex flex-col items-center gap-2 w-12 p-2 h-full border-l border-m-primary/50">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30"
                                onClick={() => editor.collapse(!state.modalClosed)}
                            >
                                <ChevronRight className={`${state.modalClosed ? "rotate-180" : ""} duration-300`} />
                            </Button>

                            {Array.from(state.openNodes).map((nodeId) => {
                                const nodeType = state.nodes[nodeId]?.nodeType ?? "function";
                                const isCurrentNode = state.currentNode?.nodeId === nodeId;
                                
                                const getBorderClass = () => {
                                    switch (nodeType) {
                                        case "function": return "border-green-500";
                                        case "trigger": return "border-blue-500";
                                        case "interactive": return "border-teal-500";
                                        default: return "border-gray-500";
                                    }
                                };
                                
                                const getBgClass = () => {
                                    if (!isCurrentNode) return "bg-transparent";
                                    switch (nodeType) {
                                        case "function": return "bg-green-500";
                                        case "trigger": return "bg-blue-500";
                                        case "interactive": return "bg-teal-500";
                                        default: return "bg-gray-500";
                                    }
                                };
                                
                                const getHoverClass = () => {
                                    switch (nodeType) {
                                        case "function": return "hover:bg-green-500";
                                        case "trigger": return "hover:bg-blue-500";
                                        case "interactive": return "hover:bg-teal-500";
                                        default: return "hover:bg-gray-500";
                                    }
                                };
                                
                                return (
                                    <Button
                                        key={nodeId}
                                        size="icon"
                                        className={`text-m-black dark:text-m-white flex flex-col justify-center items-center gap-0 rounded-sm relative border ${getBorderClass()} ${getBgClass()} ${getHoverClass()}`}
                                        onClick={() => editor.openNode(nodeId)}
                                    >
                                        {state.nodes[nodeId]?.nodeName.split(" ").slice(0, 2).map((word, i) =>
                                            <span key={i} className="text-xs">{word.length > 6 ? word.slice(0, 5) + "-" : word}</span>
                                        )}
                                    </Button>
                                );
                            })}

                            <div className="mt-auto flex flex-col items-center gap-2 w-12 p-2 border-l border-m-primary/50">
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
                        { state.currentNode && !state.modalClosed && <Modal node={state.currentNode} state={state} editor={editor} /> }
                    </div>
                    <Tabs 
                        value={Array.from(state.openCodes).find(uuid => state.codes[uuid] === state.currentCode) ?? ""} 
                        onValueChange={(value) => editor.openCode(value)}
                        className={`h-full flex flex-col bg-m-primary/50 ${state.modalClosed ? "w-full" : "w-[calc(100%-432px)]"}`}
                    >
                        <TabsList className="w-full justify-start rounded-none bg-transparent flex flex-row gap-2 h-auto">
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
                                        <ScrollArea className="max-h-64 h-min">
                                            <div className="p-1">
                                                {state.currentNode && getAllCodes(state.currentNode).map(({ codeUuid }) => (
                                                    <div
                                                        key={codeUuid}
                                                        className={`flex items-center justify-between p-2 rounded-sm cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 ${
                                                            codeUuid === activeUnpersistedCode ? "bg-blue-50 dark:bg-blue-900/20" : ""
                                                        }`}
                                                        onClick={() => {
                                                            setActiveUnpersistedCode(codeUuid);
                                                            editor.openCode(codeUuid);
                                                            setUnpersistedOpen(false);
                                                        }}
                                                    >
                                                        <span className="text-sm">{state.codes[codeUuid]?.codeName}</span>
                                                        {codeUuid === activeUnpersistedCode && <Check className="w-4 h-4 text-blue-600" />}
                                                    </div>
                                                ))}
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

                            <ScrollArea className="ml-auto">
                                <div className="p-1 flex flex-row gap-1">
                                {Array.from(state.openCodes).filter(uuid => state.codes[uuid]!.persistent).map((codeUuid) => {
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
                        <TabsContent 
                            value={state.currentCode?.uuid ?? ""}
                            className="flex-1 mt-0"
                        >
                            <CodeEditor state={state} editor={editor} />
                        </TabsContent>
                    </Tabs>
                </ResizablePanel>
            </ResizablePanelGroup>
        </main>
    );
}