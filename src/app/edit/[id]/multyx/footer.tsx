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
import { useTester } from "./tester/provider";
import compile from "./tester/compiler/index";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Separator } from "~/app/components/ui/separator";
import { Badge } from "~/app/components/ui/badge";
import type { WorkspaceNode } from "./reducer/types";
import ClientDisplayContent from "./tester/clientdisplay";

const getNodeInfo = (nodeType: string) => {
    if (nodeType === "team") return { icon: Dice5, bgColor: "bg-blue-500", borderColor: "border-blue-600", iconColor: "text-white" };
    if (nodeType === "entity") return { icon: Rocket, bgColor: "bg-emerald-500", borderColor: "border-emerald-600", iconColor: "text-white" };
    if (nodeType === "player") return { icon: Dice5, bgColor: "bg-orange-500", borderColor: "border-orange-600", iconColor: "text-white" };
    return { icon: FlaskConical, bgColor: "bg-purple-500", borderColor: "border-purple-600", iconColor: "text-white" };
};

export function EditFooter(props: { game: Game }) {
    const router = useRouter();
    const game = props.game;
    const [open, setOpen] = useState(false);
    const [activeFooterTab, setActiveFooterTab] = useState<"tester" | "clients">("tester");
    const { state, editor } = useEditor();
    const tester = useTester();
    const { 
        clearConsole, 
        clearRuntimeErrors, 
        setClientIframes, 
        serverIframeRef, 
        clientIframeRefs, 
        clientWindowMap, 
        setIsPaused, 
        setPausedNodeInfo,
        runtimeErrors
    } = tester;
    const isRunning = state.testerRunning;

    // Tester-specific state
    const [activeTesterTab, setActiveTesterTab] = useState<"server-console">("server-console");
    const [errorsExpanded, setErrorsExpanded] = useState(false);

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
    
    const editorSetTesterRunning = editor.setTesterRunning;

    // Function to run the game
    const runGame = useCallback(async () => {
        try {
            clearConsole();
            clearRuntimeErrors();
            
            setClientIframes([]);
            if (serverIframeRef.current) {
                const serverDoc = serverIframeRef.current.contentDocument;
                if (serverDoc) {
                    serverDoc.open();
                    serverDoc.write("");
                    serverDoc.close();
                }
            }

            const workspaceNodes = Object.values(state.nodes);

            const result = compile(
                workspaceNodes,
                state.gameId,
                state.entityImageUrls
            );
            if (!result) throw new Error("Failed to compile game");
            const { frontendCode, backendCode } = result;
            
            // Store compiled code for future clients
            tester.setCompiledCodes(frontendCode, backendCode);

            if (serverIframeRef.current) {
                const serverDoc = serverIframeRef.current.contentDocument;
                
                if (serverDoc) {
                    serverDoc.open();
                    serverDoc.write(backendCode);
                    serverDoc.close();
                }
            }

            editorSetTesterRunning(true);
            
            const firstClientId = crypto.randomUUID();
            setClientIframes([firstClientId]);

            setTimeout(() => {
                const iframe = clientIframeRefs.current?.get(firstClientId);
                if (iframe) {
                    const clientDoc = iframe.contentDocument;
                    if (clientDoc) {
                        clientDoc.open();
                        clientDoc.write(frontendCode);
                        clientDoc.close();
                    }
                }
            }, 100);
        } catch (e) {
            console.error("Failed to run game:", e);
            editorSetTesterRunning(false);
        }
    }, [state.nodes, state.gameId, state.entityImageUrls, editorSetTesterRunning, clearConsole, clearRuntimeErrors, setClientIframes, serverIframeRef, clientIframeRefs]);

    // Function to stop the game
    const stopGame = useCallback(() => {
        clientIframeRefs.current?.forEach((iframe) => {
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
        
        clientIframeRefs.current?.clear();
        setClientIframes([]);
        
        if (serverIframeRef.current) {
            try {
                serverIframeRef.current.src = "about:blank";
            } catch {
                try {
                    const serverDoc = serverIframeRef.current.contentDocument;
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

        clientWindowMap.current?.clear();
        setIsPaused(false);
        setPausedNodeInfo(null);
        editorSetTesterRunning(false);
    }, [editorSetTesterRunning, clientIframeRefs, setClientIframes, serverIframeRef, clientWindowMap, setIsPaused, setPausedNodeInfo]);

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
    }, [isRunning, runGame, stopGame]);

    useEffect(() => {
        if(runtimeErrors.length > 0) {
            void stopGame();
        }
    }, [runtimeErrors, stopGame]);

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

    // Auto-open footer when starting the tester
    useEffect(() => {
        if (isRunning && !open) {
            setOpen(true);
        }
    }, [isRunning, open]);

    const renderTesterTab = () => {
        if (tester.consoleMessages.length === 0 && !isRunning) {
            return (
                <div className="flex items-center justify-center h-full">
                    <div className="text-center text-slate-600 dark:text-slate-400">
                        <p className="text-lg mb-2">Click the play button to start testing your game</p>
                        <p className="text-sm">This will compile your game and run it in an isolated environment</p>
                    </div>
                </div>
            );
        }

        return (
            <div className="h-full flex flex-col">
                {/* Runtime Error Display */}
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
                
                {/* Tester Sub-Tab Header */}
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
                </div>

                {/* Tab Content */}
                <div className="flex-1 min-h-0 overflow-hidden">
                    {activeTesterTab === "server-console" && (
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
                    )}
                </div>
            </div>
        );
    };

    return (
        <>
            <div className="h-12" />
            <iframe
                ref={tester.serverIframeRef}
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
                        </Button>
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
                                                const name = node.nodeType === "workflow" ? (node as any).type : (node.node as any).name || node.nodeType;
                                                return (
                                                    <Badge className={`${nodeInfo.bgColor} ${nodeInfo.borderColor} border text-white flex items-center gap-1 px-2 py-0.5 text-xs`}>
                                                        <NodeIcon className={`w-3 h-3 ${nodeInfo.iconColor ?? ""}`} />
                                                        <span className="font-header">{name}</span>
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
                                                className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-100 dark:hover:bg-yellow-900/30"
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
                    </div>
                    <div className="flex flex-row gap-2 ml-auto mr-4 items-center">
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
                <div className={cn("bg-m-accent-ultrashallow dark:bg-m-black transition-all duration-300 border-t-2 border-m-black/15 dark:border-m-white/35 overflow-hidden", open ? "h-[calc(75vh-80px)] opacity-100" : "h-0 opacity-0")}>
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
                    
                    <div className="h-[calc(100%-41px)] relative">
                        <div className={cn("absolute inset-0 overflow-hidden", activeFooterTab === "tester" ? "visible" : "invisible pointer-events-none")}>
                            {renderTesterTab()}
                        </div>
                        <div className={cn("absolute inset-0 overflow-hidden", activeFooterTab === "clients" ? "visible" : "invisible pointer-events-none")}>
                            <ClientDisplayContent />
                        </div>
                    </div>
                </div>
            </footer>
        </>
    );
}
