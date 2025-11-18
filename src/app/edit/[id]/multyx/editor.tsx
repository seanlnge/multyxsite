"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import GraphView from "./graphview/graphview";
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from "~/app/components/ui/resizable";
import CodeEditor from "./code/code";
import { Button } from "~/app/components/ui/button";
import { Plus, BookOpenText, Code, Settings, TestTubeDiagonal } from "lucide-react";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "~/app/components/ui/dialog";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "~/app/components/ui/tooltip";
import { isNodeType, MultyxTypeToColor } from "./utils";
import { useEditor } from "./reducer/provider";
import ModalOverlay from "./modals/modaloverlay";
import ModalContent from "./modals/modalcontent";
import useWindowDimensions from "~/app/components/hooks/use-window";
import type { WorkspaceTriggerCondition, WorkspaceNode, WorkspaceNodeType, BasisNodeType, DisplayNodeType } from "./reducer/types";
import { isBasisNodeType, isDisplayNodeType } from "./utils";
import OrphanedNodeCreator from "./components/orphanednodecreator";
import BasisNodeCreator from "./components/basisnodecreator";
import { NODE_INFO } from "./nodes/nodeInfo";
import { Separator } from "~/app/components/ui/separator";
import GameTester from "./tester/gametester";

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
    // Determine default type based on active tab
    const getDefaultNodeType = () => {
        if (state.activeTab === "basis") return "function";
        const activeNode = state.nodes[state.activeTab];
        if (activeNode && isDisplayNodeType(activeNode.nodeType)) {
            return "canvas";
        }
        return "call";
    };
    type NodeTypes = Exclude<WorkspaceNodeType, "raceCase" | "switchCase">;
    const [newNodeType, setNewNodeType] = useState<NodeTypes>(getDefaultNodeType() as NodeTypes);
    
    const dimensions = useWindowDimensions();
    const width = dimensions?.width ?? 100;

    return (
        <main className="flex-1 flex flex-row bg-m-white dark:bg-m-black dark:text-m-white max-h-[calc(100vh-96px)]">
            <ResizablePanelGroup direction="horizontal" className="w-full h-full bg-m-white/80 dark:bg-m-black/80">
                <ResizablePanel className="h-full flex flex-row">
                    <GraphView />
                </ResizablePanel>

                <ResizableHandle className="opacity-0" />

                <ResizablePanel className="h-full flex flex-row" minSize={Math.round(48 / width * 100)} defaultSize={Math.round(48 / width * 100)}>
                    <div className="ml-auto flex flex-row">
                        {(() => {
                            // Determine active tab type
                            const getActiveTabType = () => {
                                if (state.activeTab === "basis") return "basis";
                                const activeNode = state.nodes[state.activeTab];
                                if (activeNode && isDisplayNodeType(activeNode.nodeType)) {
                                    return "display";
                                }
                                return "workflow";
                            };
                            
                            const activeTabType = getActiveTabType();
                            
                            // For display tabs, show nodes in the tab
                            if (activeTabType === "display") {
                                const displayRootNode = state.nodes[state.activeTab];
                                const displayNode = displayRootNode && isDisplayNodeType(displayRootNode.nodeType) 
                                    ? displayRootNode as WorkspaceNode<DisplayNodeType>
                                    : null;
                                const childNodeIds = displayNode && "children" in displayNode.node ? displayNode.node.children : [];
                                const childNodes: WorkspaceNode[] = childNodeIds
                                    .map((id: string) => state.nodes[id])
                                    .filter((node: WorkspaceNode | undefined): node is WorkspaceNode => node !== undefined);
                                
                                // Include the root display node in the list
                                
                                return (
                                    <div className="flex flex-col w-12 h-full bg-m-primary-ultralight dark:bg-m-primary-ultradark">
                                        <ScrollArea className="w-12 h-full">
                                            <div className="flex flex-col items-center gap-2 p-1">
                                                <div className="space-y-2">
                                                    {childNodes.map((node) => {
                                                        const nodeInfo = NODE_INFO[node.nodeType];
                                                        const Icon = nodeInfo.icon;
                                                        const isRootNode = node.nodeId === state.activeTab;
                                                        
                                                        return (
                                                            <TooltipProvider key={node.nodeId}>
                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <Button
                                                                            size="icon"
                                                                            className={`w-10 h-10 text-m-black dark:text-m-white flex flex-col justify-center items-center gap-0 rounded-sm relative border ${nodeInfo?.bgColor ?? ''} ${nodeInfo?.borderColor ?? ''} hover:scale-105 transition-transform ${isRootNode ? 'ring-2 ring-purple-500 ring-offset-1' : ''}`}
                                                                            onClick={() => editor.openNode(node.nodeId)}
                                                                        >
                                                                            {Icon && <Icon className="w-5 h-5" />}
                                                                        </Button>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent side="right">
                                                                        <p className="font-semibold">{node.nodeName}</p>
                                                                        <p className="text-xs text-gray-400">{nodeInfo?.shortDescription ?? node.nodeType}</p>
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            </TooltipProvider>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                            <ScrollBar orientation="vertical" className="w-1" />
                                        </ScrollArea>
                                        <div className="mt-auto flex flex-col items-center gap-2 w-12 p-2 border-t border-m-primary/50">
                                            {displayRootNode && (() => {
                                                const displayNodeInfo = NODE_INFO.display;
                                                const DisplayIcon = displayNodeInfo?.icon;
                                                return (
                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Button 
                                                                    variant="ghost" 
                                                                    size="icon" 
                                                                    className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30"
                                                                    onClick={() => editor.openNode(displayRootNode.nodeId)}
                                                                >
                                                                    {DisplayIcon && <DisplayIcon className="w-4 h-4" />}
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent side="right">
                                                                <p className="font-semibold">{displayRootNode.nodeName}</p>
                                                                <p className="text-xs text-gray-400">{displayNodeInfo?.shortDescription || "display"}</p>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>
                                                );
                                            })()}
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-blue-500/20 hover:bg-blue-500/30" onClick={() => editor.openComponent("tester")}>
                                                            <TestTubeDiagonal className="w-4 h-4" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="right">
                                                        <p className="font-semibold">Game Tester</p>
                                                        <p className="text-xs text-gray-400">Test your game</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30" onClick={() => {
                                                            setNewNodeType(getDefaultNodeType() as NodeTypes);
                                                            setIsCreateNodeDialogOpen(true);
                                                        }}>
                                                            <Plus className="w-4 h-4" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="right">
                                                        <p className="font-semibold">Add Node</p>
                                                        <p className="text-xs text-gray-400">Add a new node to the workspace</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        </div>
                                    </div>
                                );
                            }
                            
                            // For basis tab, show the BasisNodeCreator, for workflow tab show OrphanedNodeCreator
                            if (activeTabType === "basis") {
                                return (
                                    <div className="flex flex-col w-12 h-full bg-m-primary-ultralight dark:bg-m-primary-ultradark">
                                        <BasisNodeCreator />
                                        <div className="mt-auto flex flex-col items-center gap-2 w-12 p-2 border-t border-m-primary/50">
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-blue-500/20 hover:bg-blue-500/30" onClick={() => editor.openComponent("tester")}>
                                                            <TestTubeDiagonal className="w-4 h-4" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="right">
                                                        <p className="font-semibold">Game Tester</p>
                                                        <p className="text-xs text-gray-400">Test your game</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30" onClick={() => {
                                                            setNewNodeType(getDefaultNodeType() as NodeTypes);
                                                            setIsCreateNodeDialogOpen(true);
                                                        }}>
                                                            <Plus className="w-4 h-4" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="right">
                                                        <p className="font-semibold">Add Node</p>
                                                        <p className="text-xs text-gray-400">Add a new node to the workspace</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        </div>
                                    </div>
                                );
                            }
                            
                            // For workflow tabs, show the OrphanedNodeCreator
                            return (
                                <div className="flex flex-col w-12 h-full bg-m-primary-ultralight dark:bg-m-primary-ultradark">
                                    <OrphanedNodeCreator />
                                    <div className="mt-auto flex flex-col items-center gap-2 w-12 p-2 border-t border-m-primary/50">
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-blue-500/20 hover:bg-blue-500/30" onClick={() => editor.openComponent("tester")}>
                                                        <TestTubeDiagonal className="w-4 h-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent side="right">
                                                    <p className="font-semibold">Game Tester</p>
                                                    <p className="text-xs text-gray-400">Test your game</p>
                                                </TooltipContent>
                                            </Tooltip>
                                            <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30" onClick={() => {
                                                            setNewNodeType(getDefaultNodeType() as NodeTypes);
                                                            setIsCreateNodeDialogOpen(true);
                                                        }}>
                                                            <Plus className="w-4 h-4" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="right">
                                                        <p className="font-semibold">Add Node</p>
                                                        <p className="text-xs text-gray-400">Add a new node to the workspace</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                        </TooltipProvider>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>
                    <div className="h-full flex flex-col bg-m-primary/50 w-full overflow-hidden">
                        {/* Node Info Bar - Above content */}
                        {state.currentNode && state.activeComponentId !== "tester" && (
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
                                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${MultyxTypeToColor(state.currentNode.nodeType, ["bg", "text"])}`}>
                                        {state.currentNode.nodeType}
                                    </span>
                                    {isNodeType(state.currentNode, "function") && (
                                        <span className="text-xs text-slate-600 dark:text-slate-400">
                                            {state.currentNode.node.parameters?.length || 0} params
                                        </span>
                                    )}
                                    {isNodeType(state.currentNode, "state") && (
                                        <span className="text-xs text-slate-600 dark:text-slate-400">
                                            {state.currentNode.node.perClient ? "Per Client" : "Global"}
                                        </span>
                                    )}
                                    {isNodeType(state.currentNode, "trigger") && (
                                        <span className="text-xs text-slate-600 dark:text-slate-400">
                                            {formatTriggerCondition(state.currentNode.node.condition, state.nodes)}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    {/* Toggle buttons for function, state, and script nodes */}
                                    {(isNodeType(state.currentNode, "function") || isNodeType(state.currentNode, "state") || isNodeType(state.currentNode, "script")) && (
                                        <div className="flex items-center border border-purple-300 dark:border-purple-700 rounded-md overflow-hidden">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className={`rounded-none px-3 py-1 h-7 ${state.activeComponentId === state.currentNode.node.code.uuid ? "bg-purple-500 text-white hover:bg-purple-600" : "text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/50"}`}
                                                onClick={() => editor.openCode((state.currentNode as WorkspaceNode<"script" | "state" | "function">)?.node.code.uuid)}
                                            >
                                                <Code className="w-3 h-3 mr-1" />
                                                Code
                                            </Button>
                                            <div className="w-px h-4 bg-purple-300 dark:bg-purple-700" />
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className={`rounded-none px-3 py-1 h-7 ${state.activeComponentId === state.currentNode.nodeId ? "bg-purple-500 text-white hover:bg-purple-600" : "text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/50"}`}
                                                onClick={() => editor.openNode(state.currentNode?.nodeId, false)}
                                            >
                                                <Settings className="w-3 h-3 mr-1" />
                                                Settings
                                            </Button>
                                        </div>
                                    )}
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-xs text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/50"
                                        onClick={() => editor.toggleModal(true)}
                                    >
                                        <BookOpenText className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                        
                        <div className="flex-1 min-h-0 bg-m-white dark:bg-slate-900 overflow-hidden">
                            {(() => {
                                // Check if activeComponentId is "tester"
                                if (state.activeComponentId === "tester") {
                                    return <GameTester />;
                                }
                                // Check if activeComponentId is a code uuid
                                if (state.activeComponentId && state.codes[state.activeComponentId]) {
                                    const code = state.codes[state.activeComponentId];
                                    const fromNode = code ? state.nodes[code.fromNode] : undefined;
                                    const isFrontend = fromNode ? isDisplayNodeType(fromNode.nodeType) : false;
                                    return <CodeEditor selectedCodeUuid={state.activeComponentId} frontend={isFrontend} />;
                                }
                                // Check if currentNode is a function, state, or script and activeComponentId matches the code uuid
                                if (state.currentNode && (isNodeType(state.currentNode, "function") || isNodeType(state.currentNode, "state") || isNodeType(state.currentNode, "script"))) {
                                    const codeUuid = state.currentNode.node.code.uuid;
                                    if (state.activeComponentId === codeUuid) {
                                        return <CodeEditor selectedCodeUuid={codeUuid} frontend={false} />;
                                    }
                                }
                                // Otherwise show the modal content if there's a current node
                                if (state.currentNode) {
                                    return <ModalContent node={state.currentNode} />;
                                }
                                // Default welcome screen
                                return (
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
                                );
                            })()}
                        </div>

                        {/* Bottom Viewer - Display Actions or Basis Nodes */}
                        {state.activeComponentId !== "tester" && (
                            <div className="flex-shrink-0 border-t border-m-primary-light/50 bg-m-primary/50">
                                <div className="flex items-center gap-2 p-2">
                                    {(() => {
                                        // Determine active tab type
                                        const getActiveTabType = () => {
                                            if (state.activeTab === "basis") return "basis";
                                            const activeNode = state.nodes[state.activeTab];
                                            if (activeNode && isDisplayNodeType(activeNode.nodeType)) {
                                                return "display";
                                            }
                                            return "workflow";
                                        };
                                        
                                        const activeTabType = getActiveTabType();
                                    
                                    // For display tabs, show actions
                                    if (activeTabType === "display" && state.currentNode && isDisplayNodeType(state.currentNode.nodeType)) {
                                        const displayNode = state.currentNode as WorkspaceNode<DisplayNodeType>;
                                        const actions = displayNode.node.actions ?? {};
                                        const actionNames = Object.keys(actions).filter(key => actions[key as keyof typeof actions]);
                                        
                                        const openOrCreateLifecycle = (lifecycle: "initialize" | "update") => {
                                            const lifecycleCode = displayNode.node[lifecycle];
                                            if (lifecycleCode?.uuid) {
                                                editor.openCode(lifecycleCode.uuid);
                                            } else {
                                                void editor.addDisplayLifecycle(displayNode.nodeId, lifecycle, true);
                                            }
                                        };
                                        
                                        return (
                                            <TooltipProvider>
                                                {/* Modal button on the left */}
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30"
                                                    onClick={() => editor.openNode(state.currentNode?.nodeId)}
                                                >
                                                    {state.currentNode.nodeName}
                                                </Button>
                                                
                                                <ScrollArea className="flex-1">
                                                    <div className="flex gap-1">
                                                        {/* Lifecycle chips */}
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <div
                                                                    className="flex items-center gap-1 px-3 py-1 rounded-sm text-sm border cursor-pointer hover:opacity-80 transition-opacity bg-green-500/20 border-green-500/50 text-green-700 dark:text-green-300"
                                                                    onClick={() => openOrCreateLifecycle("initialize")}
                                                                >
                                                                    <span>Initialize</span>
                                                                </div>
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                                <p>Click to edit initialize lifecycle</p>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <div
                                                                    className="flex items-center gap-1 px-3 py-1 rounded-sm text-sm border cursor-pointer hover:opacity-80 transition-opacity bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300"
                                                                    onClick={() => openOrCreateLifecycle("update")}
                                                                >
                                                                    <span>Update</span>
                                                                </div>
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                                <p>Click to edit update lifecycle</p>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                        
                                                        {/* Action chips */}
                                                        {actionNames.map(actionName => {
                                                            const actionCode = actions[actionName as keyof typeof actions];
                                                            return (
                                                                <Tooltip key={actionName}>
                                                                    <TooltipTrigger asChild>
                                                                        <div
                                                                            className="flex items-center gap-1 px-3 py-1 rounded-sm text-sm border cursor-pointer hover:opacity-80 transition-opacity bg-purple-500/20 border-purple-500/50 text-purple-700 dark:text-purple-300"
                                                                            onClick={() => {
                                                                                if (actionCode && 'uuid' in actionCode && actionCode.uuid) {
                                                                                    editor.openCode(String(actionCode.uuid));
                                                                                }
                                                                            }}
                                                                        >
                                                                            <span>{actionName}</span>
                                                                        </div>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>
                                                                        <p>Click to edit {actionName} action</p>
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            );
                                                        })}
                                                    </div>
                                                    <ScrollBar orientation="horizontal" className="h-1 mt-1" />
                                                </ScrollArea>
                                            </TooltipProvider>
                                        );
                                    }
                                    
                                    // For other tabs, show basis nodes
                                    return (
                                        <TooltipProvider>
                                            <ScrollArea className="flex-1">
                                                <div className="flex gap-1">
                                                    {Object.entries(state.nodes).map(([nodeId, node]) => {
                                                        if (!node || !isBasisNodeType(node.nodeType)) return null;
                                                        
                                                        const sysType = node.nodeType.charAt(0).toUpperCase() + node.nodeType.slice(1);
                                                        const nodeInfo = NODE_INFO[node.nodeType];
                                                        
                                                        return (
                                                            <Tooltip key={nodeId}>
                                                                <TooltipTrigger asChild>
                                                                    <div
                                                                        className={`flex items-center gap-1 px-3 py-1 rounded-sm text-sm border cursor-pointer hover:opacity-80 transition-opacity ${MultyxTypeToColor(sysType, ["bg", "border", "text"])}`}
                                                                        onClick={() => editor.openNode(nodeId)}
                                                                    >
                                                                        <span>{node.nodeName}</span>
                                                                    </div>
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    <p>{nodeInfo?.shortDescription || node.nodeType}</p>
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        );
                                                    })}
                                                </div>
                                                <ScrollBar orientation="horizontal" className="h-1 mt-1" />
                                            </ScrollArea>
                                        </TooltipProvider>
                                    );
                                    })()}
                                </div>
                            </div>
                        )}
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
                            <Select value={newNodeType} onValueChange={(value) => setNewNodeType(value as typeof newNodeType)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="dark:bg-m-black dark:text-m-white">
                                    {(() => {
                                        // Determine active tab type
                                        const getActiveTabType = () => {
                                            if (state.activeTab === "basis") return "basis";
                                            const activeNode = state.nodes[state.activeTab];
                                            if (activeNode && isDisplayNodeType(activeNode.nodeType)) {
                                                return "display";
                                            }
                                            return "workflow";
                                        };
                                        
                                        const activeTabType = getActiveTabType();
                                        
                                        // Filter options based on tab type
                                        if (activeTabType === "display") {
                                            return (
                                                <>
                                                    <SelectItem value="display">Display</SelectItem>
                                                    <SelectItem value="canvas">Canvas</SelectItem>
                                                    <SelectItem value="text">Text</SelectItem>
                                                    <SelectItem value="button">Button</SelectItem>
                                                    <SelectItem value="image">Image</SelectItem>
                                                    <SelectItem value="box">Box</SelectItem>
                                                    <SelectItem value="input">Input</SelectItem>
                                                </>
                                            );
                                        } else if (activeTabType === "workflow") {
                                            return (
                                                <>
                                                    <SelectItem value="trigger">Trigger</SelectItem>
                                                    <SelectItem value="receiver">Receiver</SelectItem>
                                                    <Separator />
                                                    <SelectItem value="call">Call</SelectItem>
                                                    <SelectItem value="race">Race</SelectItem>
                                                    <SelectItem value="switch">Switch</SelectItem>
                                                    <SelectItem value="loop">Loop</SelectItem>
                                                    <SelectItem value="if">If</SelectItem>
                                                    <SelectItem value="director">Director</SelectItem>
                                                    <SelectItem value="random">Random</SelectItem>
                                                    <SelectItem value="script">Script</SelectItem>
                                                </>
                                            );
                                        } else {
                                            // Basis tab - show all basis nodes
                                            return (
                                                <>
                                                    <SelectItem value="function">Function</SelectItem>
                                                    <SelectItem value="team">Team</SelectItem>
                                                    <SelectItem value="state">State</SelectItem>
                                                    <SelectItem value="signal">Signal</SelectItem>
                                                    <Separator />
                                                    <SelectItem value="trigger">Trigger</SelectItem>
                                                    <SelectItem value="receiver">Receiver</SelectItem>
                                                    <Separator />
                                                    <SelectItem value="display">Display</SelectItem>
                                                </>
                                            );
                                        }
                                    })()}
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
                                    // Determine active tab type
                                    const getActiveTabType = () => {
                                        if (state.activeTab === "basis") return "basis";
                                        const activeNode = state.nodes[state.activeTab];
                                        if (activeNode && isDisplayNodeType(activeNode.nodeType)) {
                                            return "display";
                                        }
                                        return "workflow";
                                    };
                                    
                                    const activeTabType = getActiveTabType();
                                    
                                    // Check if it's a workflow initiator
                                    if (newNodeType === "trigger" || newNodeType === "receiver") {
                                        editor.createWorkflowInitiator(newNodeType, newNodeName.trim());
                                    } else if (["display", "canvas", "text", "button", "image", "box", "input"].includes(newNodeType)) {
                                        const parentDisplayId = activeTabType === "display" && newNodeType !== "display" 
                                            ? state.activeTab 
                                            : undefined;
                                        
                                        editor.createDisplayNode(newNodeType as DisplayNodeType, newNodeName.trim(), parentDisplayId);
                                    } else {
                                        editor.createBasisNode(newNodeType as BasisNodeType, newNodeName.trim());
                                    }
                                    setIsCreateNodeDialogOpen(false);
                                    setNewNodeName("");
                                    // Reset to appropriate default based on tab type
                                    const defaultType = activeTabType === "display" ? "canvas" : activeTabType === "workflow" ? "call" : "function";
                                    setNewNodeType(defaultType as typeof newNodeType);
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