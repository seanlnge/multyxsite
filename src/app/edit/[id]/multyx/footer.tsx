"use client";

import { Dice5, Rocket, Save, RotateCcw, Play, StopCircle, StepForward, FlaskConical, Monitor } from "lucide-react";
import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "~/app/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "~/app/components/ui/alert-dialog";
import type { Game } from "~/server/db/schema";
import { cn } from "~/lib/utils";
import { useEditor } from "./reducer/provider";
import { useTester } from "./tester/provider";
import compile from "./tester/compiler/index";
import { Separator } from "~/app/components/ui/separator";
import { Badge } from "~/app/components/ui/badge";
import ClientDisplayContent from "./tester/clientdisplay";

const getNodeInfo = (nodeType: string) => {
    if (nodeType === "team") return { icon: Dice5, bgColor: "bg-blue-500", borderColor: "border-blue-600", iconColor: "text-white" };
    if (nodeType === "entity") return { icon: Rocket, bgColor: "bg-emerald-500", borderColor: "border-emerald-600", iconColor: "text-white" };
    if (nodeType === "player") return { icon: Dice5, bgColor: "bg-orange-500", borderColor: "border-orange-600", iconColor: "text-white" };
    if (nodeType === "ui") return { icon: Monitor, bgColor: "bg-blue-500", borderColor: "border-blue-600", iconColor: "text-white" };
    return { icon: FlaskConical, bgColor: "bg-purple-500", borderColor: "border-purple-600", iconColor: "text-white" };
};

export function EditFooter(props: { game?: Game }) {
    const router = useRouter();
    const game = props.game;
    const [open, setOpen] = useState(false);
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

            const entityImageUrls = { ...state.entityImageUrls };
            Object.entries(state.entityImageRefs).forEach(([nodeId, img]) => {
                entityImageUrls[nodeId] = img.src;
            });

            const result = compile(
                workspaceNodes,
                state.gameId,
                entityImageUrls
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
    }, [state.nodes, state.gameId, state.entityImageUrls, editorSetTesterRunning, clearConsole, clearRuntimeErrors, setClientIframes, serverIframeRef, clientIframeRefs, tester, state.entityImageRefs]);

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

    // Auto-open footer when starting the tester, and close when stopping
    useEffect(() => {
        if (isRunning && !open) {
            setOpen(true);
        } else if (!isRunning && open) {
            setOpen(false);
        }
    }, [isRunning, open]);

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
                            if(!game) return;
                            e.stopPropagation();
                            router.push("/game/" + game.id);
                        }}>
                            <Dice5 /><span className="text-xl font-bold">{game?.name ?? "Multyx.io"}</span>
                        </Button>
                        <Separator orientation="vertical" className="h-6 mx-2" />
                        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                            {isRunning ? (
                                <>
                                    {tester.isPaused && (
                                        <>
                                            {tester.pausedNodeInfo && (() => {
                                                const node = state.nodes[tester.pausedNodeInfo.nodeId];
                                                if (!node) return null;
                                                const nodeInfo = getNodeInfo(node.nodeType);
                                                const NodeIcon = nodeInfo.icon;
                                                const name = node.nodeType === "workflow" ? node.type : node.node.name ?? node.nodeType;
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
                                        className="h-8 gap-2 px-3 text-red-600 hover:text-red-700 hover:bg-red-100 dark:hover:bg-red-900/30"
                                        title="Stop"
                                    >
                                        <span className="font-bold">Stop</span>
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
                                    className="h-8 gap-2 px-3 text-green-600 hover:text-green-700 hover:bg-green-100 dark:hover:bg-green-900/30"
                                    title="Run Game"
                                >
                                    <span className="font-bold">Test</span>
                                    <Play className="w-4 h-4" />
                                </Button>
                            )}
                        </div>
                    </div>
                    <div className="flex flex-row gap-2 ml-auto mr-4 items-center">
                        {game && (<>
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
                        </>)}

                        <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={(e) => {
                                if(!game) return;
                                e.stopPropagation();
                                router.push("/deploy/" + game.id);
                            }}
                            className="h-8 w-8 p-0"
                            title="Deploy game"
                        >
                            <Rocket className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
                <div className={cn("bg-m-accent-ultrashallow dark:bg-m-black transition-all duration-300 border-t-2 border-m-black/15 dark:border-m-white/35 overflow-hidden", open ? "h-[calc(100vh-48px-48px)] opacity-100" : "h-0 opacity-0")}>
                    <div className="h-full relative">
                        <ClientDisplayContent />
                    </div>
                </div>
            </footer>
        </>
    );
}
