"use client";

import { ChevronDown, ChevronUp, Dice5, Rocket, Save, RotateCcw, Play, StopCircle, Pause, StepForward, FlaskConical, ImagePlay } from "lucide-react";
import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import type { KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "~/app/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "~/app/components/ui/alert-dialog";
import type { Game } from "~/server/db/schema";
import { cn } from "~/lib/utils";
import { useEditor } from "./reducer/provider";
//import { useTester, type ServerNodeLogEntry } from "./tester/provider";
//import compile from "./tester/compiler/index";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Separator } from "~/app/components/ui/separator";
import { Badge } from "~/app/components/ui/badge";
import { getNodeInfo } from "./nodes/nodeInfo";
import type { WorkspaceNode } from "./reducer/types";
import { isWorkflowInitiatorNodeType } from "./utils";
//import ClientDisplayContent from "./tester/clientdisplay";

export function EditFooter(props: { game: Game }) {
    const router = useRouter();
    const game = props.game;
    const [open, setOpen] = useState(false);
    const [activeFooterTab, setActiveFooterTab] = useState<"tester" | "clients">("tester");
    const { state, editor } = useEditor();
    //const tester = useTester();
    const isRunning = state.testerRunning;

    // Tester-specific state
    const [activeTesterTab, setActiveTesterTab] = useState<"server-console" | "workflow-log">("server-console");
    const [errorsExpanded, setErrorsExpanded] = useState(false);
    const [expandedNodeId, setExpandedNodeId] = useState<string | null>(null);

    const handleSave = async () => {
        try {
            await editor.saveChanges();
        } catch (error) {
            console.error('Failed to save:', error);
        }
    };

    const handleReset = () => {
        editor.clearChanges();
    };
/* 
    // Console key handler
    const handleServerConsoleKeyDown = useCallback((event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            event.preventDefault();
            tester.handleConsoleSubmit(tester.consoleInput, isRunning);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            tester.handleArrowUp();
        } else if (event.key === "ArrowDown") {
            event.preventDefault();
            tester.handleArrowDown();
        }
    }, [tester, isRunning]);

    // Track previous running state to detect transitions
    const prevRunningRef = useRef(isRunning);
    const hasStartedRef = useRef(false);
    
    // Watch testerRunning state and start/stop game accordingly
    useEffect(() => {
        const wasRunning = prevRunningRef.current;
        const isNowRunning = isRunning;
        
        if (isNowRunning && !hasStartedRef.current) {
            void runGame();
            hasStartedRef.current = true;
        }
        
        if (wasRunning && !isNowRunning) {
            stopGame();
            hasStartedRef.current = false;
        }
        
        prevRunningRef.current = isNowRunning;
    }, [isRunning]); // eslint-disable-line react-hooks/exhaustive-deps

    // Function to ensure all codes are loaded
    const ensureCodesLoaded = useCallback(async () => {
        const codesToLoad = Object.entries(state.codes)
            .filter(([_, code]) => code && code.code === null && code.url)
            .map(([uuid, _]) => uuid);
        
        if (codesToLoad.length > 0) {
            await Promise.all(
                codesToLoad.map((uuid) => editor.load(uuid))
            );
        }
        
        return true;
    }, [state.codes, editor]);

    // Function to run the game
    const runGame = useCallback(async () => {
        try {
            tester.clearConsole();
            tester.clearServerNodeLog();
            tester.setSelectedTriggerId(null);
            tester.clearRuntimeErrors();
            
            tester.setClientIframes([]);
            if (tester.serverIframeRef.current) {
                const serverDoc = tester.serverIframeRef.current.contentDocument;
                if (serverDoc) {
                    serverDoc.open();
                    serverDoc.write("");
                    serverDoc.close();
                }
            }

            await ensureCodesLoaded();

            const workspaceNodes = Object.values(state.nodes);
            const codesMap = new Map<string, string>();
            Object.entries(state.codes).forEach(([uuid, code]) => {
                if (code?.code) {
                    codesMap.set(uuid, code.code);
                }
            });

            /* const { frontendCode, backendCode } = compile(
                workspaceNodes,
                codesMap,
                state.gameId
            ); *

            if (tester.serverIframeRef.current) {
                const serverDoc = tester.serverIframeRef.current.contentDocument;
                
                if (serverDoc) {
                    serverDoc.open();
                    serverDoc.write(backendCode);
                    serverDoc.close();
                }
            }

            editor.setTesterRunning(true);
            
            const firstClientId = crypto.randomUUID();
            tester.setClientIframes([firstClientId]);

            setTimeout(() => {
                const iframe = tester.clientIframeRefs.current?.get(firstClientId);
                if (iframe) {
                    const clientDoc = iframe.contentDocument;
                    if (clientDoc) {
                        clientDoc.open();
                        clientDoc.write(frontendCode);
                        clientDoc.close();
                    }
                }
            }, 100);
        } catch {
            editor.setTesterRunning(false);
        }
    }, [ensureCodesLoaded, state.nodes, state.codes, state.gameId, editor, tester]);

    // Function to stop the game
    const stopGame = useCallback(() => {
        tester.clientIframeRefs.current?.forEach((iframe) => {
            if (iframe) {
                try {
                    if (iframe.contentWindow) {
                        iframe.contentWindow.postMessage({ type: "BROWSER_WS_CLOSE" }, "*");
                    }
                } catch {
                    // Ignore errors
                }
                try {
                    iframe.src = "about:blank";
                } catch {
                    try {
                        const doc = iframe.contentDocument;
                        if (doc) {
                            doc.open();
                            doc.write("");
                            doc.close();
                        }
                    } catch {
                        // Ignore cross-origin errors
                    }
                }
            }
        });
        
        tester.clientIframeRefs.current?.clear();
        tester.setClientIframes([]);
        
        if (tester.serverIframeRef.current) {
            try {
                tester.serverIframeRef.current.src = "about:blank";
            } catch {
                try {
                    const serverDoc = tester.serverIframeRef.current.contentDocument;
                    if (serverDoc) {
                        serverDoc.open();
                        serverDoc.write("");
                        serverDoc.close();
                    }
                } catch {
                    // Ignore errors
                }
            }
        }

        tester.clientWindowMap.current?.clear();
        tester.setIsPaused(false);
        tester.setPausedNodeInfo(null);
        editor.setTesterRunning(false);
    }, [editor, tester]);

    useEffect(() => {
        if(tester.runtimeErrors.length > 0) {
            void stopGame();
        }
    }, [tester.runtimeErrors, stopGame]);

    useEffect(() => {
        setExpandedNodeId(null);
    }, [tester.selectedTriggerId]); */

    // Helper function to format trigger condition details
    /* const formatTriggerDetails = useCallback((initiatorNode: WorkspaceNode<"trigger" | "receiver">): string => {
        if (initiatorNode.nodeType === "trigger") {
            const condition = (initiatorNode as WorkspaceNode<"trigger">).node.condition;
            if (!condition) return "No condition";

            const formatCondition = (cond: typeof condition): string => {
                if (!cond) return "";
                
                let nodeName = "Unknown";
                if (cond.uuid === "multyx") {
                    nodeName = "Multyx";
                } else {
                    const node = state.nodes[cond.uuid];
                    if (node) {
                        nodeName = node.nodeName;
                    }
                }
                
                const event = cond.state ?? "Unknown";
                let result = `${nodeName} → ${event}`;
                
                if (cond.and) {
                    result += ` AND ${formatCondition(cond.and)}`;
                }
                if (cond.or) {
                    result += ` OR ${formatCondition(cond.or)}`;
                }
                
                return result;
            };

            return formatCondition(condition);
        } else if (initiatorNode.nodeType === "receiver") {
            const receiverNode = initiatorNode as WorkspaceNode<"receiver">;
            return `Signal: ${receiverNode.node.signalName}`;
        }
        return "Unknown";
    }, [state.nodes]);

    // Get unique initiators from serverNodeLog
    const uniqueInitiators = useMemo(() => {
        const initiatorArray: Array<{ initiatorId: string; run: number; executionCount: number }> = [];
        
        tester.serverNodeLog.forEach((executions, triggerId) => {
            if (executions.length > 0) {
                const latestExecution = executions[executions.length - 1];
                if (latestExecution && latestExecution.length > 0) {
                    const latestRun = latestExecution[0]!.run;
                    initiatorArray.push({
                        initiatorId: triggerId,
                        run: latestRun,
                        executionCount: executions.length
                    });
                }
            }
        });
        
        return initiatorArray.sort((a, b) => b.run - a.run);
    }, [tester.serverNodeLog]);

    // Get nodes filtered by selected initiator
    const filteredNodes = useMemo(() => {
        if (tester.selectedTriggerId === null) {
            return [];
        }
        const executions = tester.serverNodeLog.get(tester.selectedTriggerId) ?? [];
        const allNodes: Array<{ id: string, depth: number, triggerId: string, parentId: string, run: number }> = [];
        for (let i = executions.length - 1; i >= 0; i--) {
            allNodes.push(...executions[i]!);
        }
        return allNodes;
    }, [tester.serverNodeLog, tester.selectedTriggerId]);

    // Function to pause workflows
    const pauseWorkflows = useCallback(() => {
        tester.serverIframeRef.current?.contentWindow?.postMessage({
            type: "PAUSE"
        }, "*");
    }, [tester.serverIframeRef]);

    // Function to continue workflows
    const continueWorkflows = useCallback(() => {
        tester.serverIframeRef.current?.contentWindow?.postMessage({
            type: "MULTYX_CONTINUE"
        }, "*");
        tester.setIsPaused(false);
        tester.setPausedNodeInfo(null);
    }, [tester]);

    // Function to step to next workflow node
    const stepWorkflow = useCallback(() => {
        tester.serverIframeRef.current?.contentWindow?.postMessage({
            type: "MULTYX_STEP"
        }, "*");
    }, [tester.serverIframeRef]);

    // Function to build node stack
    const buildNodeStack = useCallback((nodeId: string, parentId: string, run: number, triggerId: string): Array<{ id: string; isMultyx: boolean }> => {
        const stack: Array<{ id: string; isMultyx: boolean }> = [];
        const executions = tester.serverNodeLog.get(triggerId) ?? [];
        
        let execution: Array<ServerNodeLogEntry> | undefined;
        for (const exec of executions) {
            if (exec.some(entry => entry.id === nodeId)) {
                execution = exec;
                break;
            }
        }
        
        execution ??= executions.find(exec => exec.length > 0 && exec[0]!.run === run);
        
        if (!execution) return [{ id: nodeId, isMultyx: false }];
        
        const nodeMap = new Map<string, { id: string; parentId: string }>();
        execution.forEach(entry => {
            nodeMap.set(entry.id, entry);
        });
        
        let currentParentId: string | null = parentId;
        let depth = 0;
        const maxDepth = 8;
        
        const reverseStack: Array<{ id: string; isMultyx: boolean }> = [];
        
        while (currentParentId && depth < maxDepth) {
            if (currentParentId === "multyx") {
                reverseStack.push({ id: "multyx", isMultyx: true });
                break;
            }
            
            const parentEntry = nodeMap.get(currentParentId);
            if (parentEntry) {
                reverseStack.push({ id: currentParentId, isMultyx: false });
                currentParentId = parentEntry.parentId;
            } else {
                reverseStack.push({ id: currentParentId, isMultyx: false });
                break;
            }
            depth++;
        }
        
        stack.push(...reverseStack.reverse());
        stack.push({ id: nodeId, isMultyx: false });
        
        return stack;
    }, [tester.serverNodeLog]);

    const handleNodeClick = useCallback((nodeId: string) => {
        setExpandedNodeId(prev => prev === nodeId ? null : nodeId);
    }, []);

    const handleOpenNode = useCallback((nodeId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const node = state.nodes[nodeId];
        if (!node) return;
        
        if (isDisplayNodeType(node.nodeType)) {
            editor.setActiveTab(node.nodeId);
        } else if (isWorkflowInitiatorNodeType(node.nodeType)) {
            editor.setActiveTab(node.nodeId);
        } else {
            editor.openNode(node.nodeId);
        }
    }, [state.nodes, editor]); */

    // Auto-open footer when starting the tester
    useEffect(() => {
        if (isRunning && !open) {
            setOpen(true);
        }
    }, [isRunning]); // eslint-disable-line react-hooks/exhaustive-deps

    return <>
        <div className="h-12" />
        {/* Hidden server iframe - always rendered so it's available */}
        <iframe
            //ref={tester.serverIframeRef}
            className="hidden"
            title="Game Server"
        />
        <footer className="transition-all duration-200 fixed bottom-0 w-full bg-m-accent-ultrashallow dark:bg-m-black dark:text-m-white flex flex-col text-sm z-40">
            <div className="cursor-pointer flex flex-row justify-between items-center h-12" onClick={() => setOpen(!open)}>
                <div className="gap-2 ml-4 mr-auto flex flex-row items-center">
                    <Button variant="ghost" onClick={e => {
                        e.stopPropagation();
                        router.push("/game/" + game.id);
                    }}>
                        <Dice5 /><span className="text-xl font-bold">{game.name}</span>
                    </Button></div>
                    
                    {/* Tester Controls *}
                    <Separator orientation="vertical" className="h-6 mx-2" />
                    <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                        {isRunning ? (
                            <>
                                {!tester.isPaused ? (
                                    <Button
                                        onClick={pauseWorkflows}
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 w-8 p-0 text-yellow-600 hover:text-yellow-700 hover:bg-yellow-100 dark:hover:bg-yellow-900/30"
                                        title="Pause"
                                    >
                                        <Pause className="w-4 h-4" />
                                    </Button>
                                ) : (
                                    <>
                                        {tester.pausedNodeInfo && (() => {
                                            const node = state.nodes[tester.pausedNodeInfo.nodeId];
                                            if (!node) return null;
                                            const nodeInfo = getNodeInfo(node.nodeType);
                                            const NodeIcon = nodeInfo.icon;
                                            return (
                                                <Badge className={`${nodeInfo.bgColor} ${nodeInfo.borderColor} border text-white flex items-center gap-1 px-2 py-0.5 text-xs`}>
                                                    <NodeIcon className={`w-3 h-3 ${nodeInfo.iconColor ?? ""}`} />
                                                    <span className="font-header">{node.nodeName}</span>
                                                </Badge>
                                            );
                                        })()}
                                        <Button
                                            onClick={continueWorkflows}
                                            variant="ghost"
                                            size="sm"
                                            className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-100 dark:hover:bg-green-900/30"
                                            title="Continue"
                                        >
                                            <Play className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            onClick={stepWorkflow}
                                            variant="ghost"
                                            size="sm"
                                            className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-100 dark:hover:bg-blue-900/30"
                                            title="Step"
                                        >
                                            <StepForward className="w-4 h-4" />
                                        </Button>
                                    </>
                                )}
                                <Button
                                    onClick={stopGame}
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-100 dark:hover:bg-red-900/30"
                                    title="Stop"
                                >
                                    <StopCircle className="w-4 h-4" />
                                </Button>
                            </>
                        ) : (
                            <Button
                                id="run-game-button"
                                onClick={() => {
                                    editor.setTesterRunning(true);
                                    setOpen(true);
                                }}
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-100 dark:hover:bg-green-900/30"
                                title="Run Game"
                            >
                                <Play className="w-4 h-4" />
                            </Button>
                        )}
                    </div>
                </div>*/}
                <div className="flex flex-row gap-2 ml-auto mr-4 items-center">
                    {/* Save Button */}
                    <Button 
                        id="save-button"
                        variant="ghost" 
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            void handleSave();
                        }}
                        disabled={!state.changeTracker.hasUnsavedChanges || state.saving}
                        className="h-8 w-8 p-0"
                        title="Save changes"
                    >
                        <Save className="h-4 w-4" />
                    </Button>

                    {/* Reset Button */}
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={(e) => e.stopPropagation()}
                                disabled={!state.changeTracker.hasUnsavedChanges}
                                className="h-8 w-8 p-0"
                                title="Reset changes"
                            >
                                <RotateCcw className="h-4 w-4" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Reset Changes</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Are you sure you want to reset all unsaved changes? This action cannot be undone.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={(e) => {
                                    e.stopPropagation();
                                    handleReset();
                                }}>Reset Changes</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>

                    {/* Deploy Button */}
                    <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            router.push("/deploy/" + game.id);
                        }}
                        className="h-8 w-8 p-0"
                        title="Deploy game"
                    >
                        <Rocket className="h-4 w-4" />
                    </Button>

                    {open ? <ChevronUp className="size-6" /> : <ChevronDown className="size-6" />}
                </div>
            </div>
            {/* <div className={cn("bg-m-accent-ultrashallow dark:bg-m-black transition-all duration-300 border-t-2 border-m-black/15 dark:border-m-white/35 overflow-hidden", open ? "h-[calc(75vh-80px)] opacity-100" : "h-0 opacity-0")}>
                {/* Tab Header *}
                <div className="flex border-b border-m-black/10 dark:border-m-white/20">
                    <button
                        onClick={() => setActiveFooterTab("tester")}
                        className={cn(
                            "flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors",
                            activeFooterTab === "tester"
                                ? "bg-m-white dark:bg-slate-900 text-m-accent border-b-2 border-m-accent"
                                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                        )}
                    >
                        <FlaskConical className="w-4 h-4" />
                        Tester
                    </button>
                    <button
                        onClick={() => setActiveFooterTab("clients")}
                        className={cn(
                            "flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors",
                            activeFooterTab === "clients"
                                ? "bg-m-white dark:bg-slate-900 text-m-accent border-b-2 border-m-accent"
                                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                        )}
                    >
                        <ImagePlay className="w-4 h-4" />
                        Clients
                        {tester.clientIframes.length > 0 && (
                            <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                                {tester.clientIframes.length}
                            </Badge>
                        )}
                    </button>
                </div>
                
                {/* Tab Content *}
                <div className="h-[calc(100%-41px)] overflow-hidden">
                    {activeFooterTab === "tester" ? (
                        <div className="h-full flex flex-col">
                            {tester.consoleMessages.length === 0 && !isRunning ? (
                                <div className="flex items-center justify-center h-full">
                                    <div className="text-center text-slate-600 dark:text-slate-400">
                                        <p className="text-lg mb-2">Click the play button to start testing your game</p>
                                        <p className="text-sm">This will compile your game and run it in an isolated environment</p>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Runtime Error Display *}
                                    {tester.runtimeErrors.length > 0 && (
                                        <div className={`border-b border-red-500/50 bg-red-900/20 shrink-0 ${errorsExpanded ? "bg-red-900/50" : ""}`}>
                                            <div
                                                className={`flex items-center justify-between px-4 py-2 cursor-pointer transition-colors ${errorsExpanded ? "hover:bg-transparent" : "hover:bg-red-900/30"}`}
                                                onClick={() => setErrorsExpanded(!errorsExpanded)}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span className="text-red-500 font-semibold">
                                                        {tester.runtimeErrors.length} Runtime Error{tester.runtimeErrors.length !== 1 ? "s" : ""}
                                                    </span>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-red-500 hover:text-red-400 hover:bg-red-900/40"
                                                >
                                                    {errorsExpanded ? (
                                                        <>
                                                            <ChevronUp className="w-4 h-4 mr-1" />
                                                            Hide Details
                                                        </>
                                                    ) : (
                                                        <>
                                                            <ChevronDown className="w-4 h-4 mr-1" />
                                                            Show Details
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                            
                                            {errorsExpanded && (
                                                <div className="px-4 pb-4 max-h-64 overflow-y-auto">
                                                    <ScrollArea className="h-full">
                                                        {tester.runtimeErrors.map((error, index) => (
                                                            <div
                                                                key={index}
                                                                className="mb-3 p-3 bg-red-950/50 border border-red-500/30 rounded-md"
                                                            >
                                                                <div className="flex items-start gap-2">
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-red-400 font-semibold text-sm mb-1">
                                                                            {error.message}
                                                                        </p>
                                                                        <div className="text-xs text-slate-400 mb-2 space-y-0.5">
                                                                            <p>{new Date(error.timestamp).toLocaleTimeString()}</p>
                                                                            {error.source && (
                                                                                <p>
                                                                                    Source: {error.source}
                                                                                    {error.lineno !== undefined && error.colno !== undefined && (
                                                                                        <span> (Line {error.lineno}, Column {error.colno})</span>
                                                                                    )}
                                                                                </p>
                                                                            )}
                                                                        </div>
                                                                        {error.stack && (
                                                                            <pre className="text-xs text-red-300/70 font-mono bg-black/30 p-2 rounded overflow-x-auto whitespace-pre-wrap wrap-break-word">
                                                                                {error.stack}
                                                                            </pre>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                        <ScrollBar orientation="vertical" />
                                                    </ScrollArea>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    
                                    {/* Tester Sub-Tab Header *}
                                    <div className="w-full flex bg-slate-300 dark:bg-m-primary-dark/70 shrink-0">
                                        <button
                                            onClick={() => setActiveTesterTab("server-console")}
                                            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                                                activeTesterTab === "server-console"
                                                    ? "bg-m-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                                            }`}
                                        >
                                            Server Console
                                        </button>
                                        <button
                                            id="workflow-log-button"
                                            onClick={() => setActiveTesterTab("workflow-log")}
                                            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                                                activeTesterTab === "workflow-log"
                                                    ? "bg-m-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                                            }`}
                                        >
                                            Workflow Log
                                        </button>
                                    </div>

                                    {/* Tab Content *}
                                    <div className="flex-1 min-h-0 overflow-hidden">
                                        {activeTesterTab === "server-console" ? (
                                            <div className="text-green-400 font-mono text-sm border border-slate-800 dark:bg-m-primary-dark/10 flex flex-col h-full">
                                                <ScrollArea ref={tester.consoleScrollAreaRef} className="flex-1 min-h-0">
                                                    <div className="p-2">
                                                        {tester.consoleMessages.length === 0 ? (
                                                            <div className="text-slate-500 italic">No console output yet...</div>
                                                        ) : (
                                                            tester.consoleMessages.map((message, index) => (
                                                                <div key={index} className="mb-1">
                                                                    {message}
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                    <ScrollBar orientation="vertical" />
                                                </ScrollArea>
                                                <div className="border-t-2 border-slate-700 bg-slate-900 shrink-0">
                                                    <input
                                                        type="text"
                                                        value={tester.consoleInput}
                                                        onChange={(event) => tester.setConsoleInput(event.target.value)}
                                                        onKeyDown={handleServerConsoleKeyDown}
                                                        spellCheck={false}
                                                        autoComplete="off"
                                                        className="w-full bg-slate-800 text-green-400 placeholder:text-slate-500 font-mono text-sm px-3 py-2 focus:outline-hidden focus:ring-1 focus:ring-m-primary"
                                                        placeholder="Enter server command..."
                                                    />
                                                </div>
                                            </div>
                                        ) : (
                                            <div id="workflow-log-panel" className="border-2 border-blue-500/30 overflow-hidden shadow-lg bg-slate-900 text-green-400 font-mono text-sm h-full flex flex-col">
                                                {tester.selectedTriggerId === null ? (
                                                    <ScrollArea className="flex-1 p-4">
                                                        {uniqueInitiators.length === 0 ? (
                                                            <div className="text-slate-500 italic">No workflow initiators executed yet...</div>
                                                        ) : (
                                                            <div className="flex flex-col gap-2" id="workflow-log-initiators-list">
                                                                {uniqueInitiators.map(({ initiatorId, run, executionCount }) => {
                                                                    const initiatorNode = state.nodes[initiatorId];
                                                                    if (!initiatorNode || (initiatorNode.nodeType !== "trigger" && initiatorNode.nodeType !== "receiver")) return null;
                                                                    
                                                                    const initiatorInfo = getNodeInfo(initiatorNode.nodeType);
                                                                    const InitiatorIcon = initiatorInfo.icon;
                                                                    const details = formatTriggerDetails(initiatorNode as WorkspaceNode<"trigger" | "receiver">);
                                                                    const executions = tester.serverNodeLog.get(initiatorId) ?? [];
                                                                    const totalNodeCount = executions.reduce((sum, exec) => sum + exec.length, 0);
                                                                    const instanceText = executionCount === 21 ? "20+ instances" : `${executionCount} instance${executionCount !== 1 ? "s" : ""}`;
                                                                    
                                                                    return (
                                                                        <div
                                                                            workflow-log-initiator-button="true"
                                                                            key={initiatorId}
                                                                            onClick={() => tester.setSelectedTriggerId(initiatorId)}
                                                                            className={`cursor-pointer text-white font-header rounded-lg border-2 ${initiatorInfo.borderColor} ${initiatorInfo.bgColor} px-3 py-2 flex items-center gap-2 hover:opacity-80 transition-opacity`}
                                                                            title={details}
                                                                        >
                                                                            <InitiatorIcon className={`w-4 h-4 ${initiatorInfo.iconColor ?? ""}`} />
                                                                            <span className="flex-1">{initiatorNode.nodeName}</span>
                                                                            <span className="text-xs opacity-70">{details}</span>
                                                                            <span className="text-xs opacity-60">({instanceText}, {totalNodeCount} nodes)</span>
                                                                            <span className="text-xs opacity-60">Run: {run}</span>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                        <ScrollBar orientation="vertical" />
                                                    </ScrollArea>
                                                ) : (
                                                    <div id="workflow-log-nodes-list" className="flex flex-col h-full">
                                                        <div className="border-b border-slate-700 p-2 flex items-center gap-2">
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => tester.setSelectedTriggerId(null)}
                                                                className="shrink-0 text-xs h-7"
                                                            >
                                                                ← Back
                                                            </Button>
                                                            {(() => {
                                                                const initiatorNode = state.nodes[tester.selectedTriggerId];
                                                                if (!initiatorNode) return null;
                                                                const initiatorInfo = getNodeInfo(initiatorNode.nodeType);
                                                                const InitiatorIcon = initiatorInfo.icon;
                                                                const details = formatTriggerDetails(initiatorNode as WorkspaceNode<"trigger" | "receiver">);
                                                                return (
                                                                    <>
                                                                        <InitiatorIcon className={`w-4 h-4 ${initiatorInfo.iconColor ?? ""}`} />
                                                                        <span className="text-sm font-semibold">{initiatorNode.nodeName}</span>
                                                                        <span className="text-xs opacity-70">{details}</span>
                                                                    </>
                                                                );
                                                            })()}
                                                        </div>
                                                        <ScrollArea className="flex-1 p-4">
                                                            {filteredNodes.length === 0 ? (
                                                                <div className="text-slate-500 italic">No nodes executed for this initiator yet...</div>
                                                            ) : (
                                                                <>
                                                                    <div className="flex flex-col gap-1">
                                                                        {filteredNodes.slice(0, tester.displayedNodeCount).map(({ id, depth, parentId, run }, index, array) => {
                                                                            const node = state.nodes[id];
                                                                            if(!node) return <div key={index} className="mb-1 h-6 w-18 bg-gray-500/50 text-gray-500">Unknown</div>;
                                                                            const nodeInfo = getNodeInfo(node.nodeType);
                                                                            const NodeIcon = nodeInfo.icon;
                                                                            const isExpanded = expandedNodeId === id;
                                                                            
                                                                            return (<div key={index}>
                                                                                { index > 0 && array[index - 1]?.run !== run && ((array[index-1]?.run ?? 0) - run) > 0 && (
                                                                                    <div className="w-full flex items-center gap-2 mb-1">
                                                                                        <span className="text-xs opacity-60 font-sans text-slate-500 text-nowrap">{(array[index - 1]?.run ?? 0) - run} ms</span>
                                                                                        <div className="h-0.5 w-full bg-gray-500/50 rounded-full relative"></div>
                                                                                    </div>
                                                                                )}
                                                                                <div className="mb-1">
                                                                                    <div 
                                                                                        className={`text-white font-header rounded-lg border-2 ${nodeInfo.borderColor} ${nodeInfo.bgColor} px-2 py-1 flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity ${isExpanded ? "rounded-b-none" : ""}`}
                                                                                        style={{ marginLeft: `${depth * 18}px` }}
                                                                                        onClick={() => handleNodeClick(id)}
                                                                                    >
                                                                                        <NodeIcon className={`w-4 h-4 ${nodeInfo.iconColor ?? ""}`} />
                                                                                        <span>{node.nodeName}</span>
                                                                                        <span className="text-xs opacity-60 ml-auto">Run: {run}</span>
                                                                                    </div>
                                                                                    {isExpanded && (() => {
                                                                                        const nodeStack = buildNodeStack(id, parentId, run, tester.selectedTriggerId!);
                                                                                        return (
                                                                                            <div 
                                                                                                className={`${nodeInfo.bgColor} ${nodeInfo.borderColor} border-2 border-t-0 rounded-b-lg p-3 space-y-3 text-sm`}
                                                                                                style={{ marginLeft: `${depth * 18}px` }}
                                                                                            >
                                                                                                <div>
                                                                                                    <div className="text-xs font-semibold text-slate-400 mb-2">Node Stack</div>
                                                                                                    <div className="flex items-center gap-2 flex-wrap">
                                                                                                        {nodeStack.map((stackItem, stackIndex) => {
                                                                                                            if (stackItem.isMultyx) {
                                                                                                                return (
                                                                                                                    <div key={stackIndex} className="flex items-center gap-2">
                                                                                                                        <div className="bg-purple-500/50 border-2 border-purple-500 rounded-lg px-2 py-1 flex items-center gap-1.5">
                                                                                                                            <span className="text-xs font-header text-white">Multyx</span>
                                                                                                                        </div>
                                                                                                                        {stackIndex < nodeStack.length - 1 && (
                                                                                                                            <span className="text-slate-400">→</span>
                                                                                                                        )}
                                                                                                                    </div>
                                                                                                                );
                                                                                                            }
                                                                                                            
                                                                                                            const stackNode = state.nodes[stackItem.id];
                                                                                                            if (!stackNode) {
                                                                                                                return (
                                                                                                                    <div key={stackIndex} className="flex items-center gap-2">
                                                                                                                        <div className="bg-gray-500/50 border-2 border-gray-500 rounded-lg px-2 py-1">
                                                                                                                            <span className="text-xs text-white">Unknown</span>
                                                                                                                        </div>
                                                                                                                        {stackIndex < nodeStack.length - 1 && (
                                                                                                                            <span className="text-slate-400">→</span>
                                                                                                                        )}
                                                                                                                    </div>
                                                                                                                );
                                                                                                            }
                                                                                                            
                                                                                                            const stackNodeInfo = getNodeInfo(stackNode.nodeType);
                                                                                                            const StackNodeIcon = stackNodeInfo.icon;
                                                                                                            const isCurrentNode = stackItem.id === id;
                                                                                                            
                                                                                                            return (
                                                                                                                <div key={stackIndex} className="flex items-center gap-2">
                                                                                                                    <div
                                                                                                                        className={`${stackNodeInfo.bgColor} ${stackNodeInfo.borderColor} border-2 rounded-lg px-2 py-1 flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity`}
                                                                                                                        onClick={(e) => {
                                                                                                                            e.stopPropagation();
                                                                                                                            handleOpenNode(stackItem.id, e);
                                                                                                                        }}
                                                                                                                        title={isCurrentNode ? "Current Node" : `Click to open ${stackNode.nodeName}`}
                                                                                                                    >
                                                                                                                        <StackNodeIcon className={`w-3 h-3 ${stackNodeInfo.iconColor ?? ""}`} />
                                                                                                                        <span className="text-xs font-header text-white">{stackNode.nodeName}</span>
                                                                                                                    </div>
                                                                                                                    {stackIndex < nodeStack.length - 1 && (
                                                                                                                        <span className="text-slate-400">→</span>
                                                                                                                    )}
                                                                                                                </div>
                                                                                                            );
                                                                                                        })}
                    </div>
                                                                                                </div>
                                                                                            </div>
                                                                                        );
                                                                                    })()}
                                                                                </div>
                                                                            </div>);
                                                                        })}
                                                                    </div>
                                                                    {filteredNodes.length > tester.displayedNodeCount && (
                                                                        <div className="mt-4 flex justify-center">
                                                                            <Button
                                                                                variant="outline"
                                                                                size="sm"
                                                                                onClick={() => tester.setDisplayedNodeCount(prev => prev + 100)}
                                                                                className="text-xs"
                                                                            >
                                                                                Load More ({filteredNodes.length - tester.displayedNodeCount} remaining)
                                                                            </Button>
                                                                        </div>
                                                                    )}
                                                                </>
                                                            )}
                                                            <ScrollBar orientation="vertical" />
                                                        </ScrollArea>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    ) : (
                        <ClientDisplayContent />
                    )}
                </div>
            </div> */}
        </footer>
    </>;
}
