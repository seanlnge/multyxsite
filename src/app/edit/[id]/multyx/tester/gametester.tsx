"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { Button } from "~/app/components/ui/button";
import { Play, StopCircle, X, Pause, StepForward } from "lucide-react";
import { useEditor } from "../reducer/provider";
import compile from "./compiler/index";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "~/app/components/ui/tabs";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "~/app/components/ui/resizable";
import { Separator } from "~/app/components/ui/separator";
import { Badge } from "~/app/components/ui/badge";
import { getNodeInfo } from "../nodes/nodeInfo";
import type { WorkspaceNode } from "../reducer/types";

export default function GameTester() {
    const { state, editor } = useEditor();
    const [isRunning, setIsRunning] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [pausedNodeInfo, setPausedNodeInfo] = useState<{ nodeId: string; triggerId: string; depth: number } | null>(null);
    const [clientIframes, setClientIframes] = useState<string[]>([]);
    const [consoleMessages, setConsoleMessages] = useState<string[]>([]);
    const [consoleInput, setConsoleInput] = useState<string>("");
    const [consoleHistory, setConsoleHistory] = useState<string[]>([]);
    // Map<triggerId, Array<workflowExecution>> where each workflowExecution is Array<{ id, depth, triggerId, run }>
    const [serverNodeLog, setServerNodeLog] = useState<Map<string, Array<Array<{ id: string, depth: number, triggerId: string, run: number }>>>>(new Map());
    const [historyIndex, setHistoryIndex] = useState<number>(-1);
    const [selectedTriggerId, setSelectedTriggerId] = useState<string | null>(null);
    const [displayedNodeCount, setDisplayedNodeCount] = useState<number>(100);
    const serverIframeRef = useRef<HTMLIFrameElement>(null);
    const clientIframeRefs = useRef<Map<string, HTMLIFrameElement>>(new Map());
    // Map to track which client window corresponds to which client ID
    const clientWindowMap = useRef<Map<Window, string>>(new Map());
    const consoleScrollAreaRef = useRef<HTMLDivElement>(null);

    // Auto-scroll console to bottom when new messages arrive
    useEffect(() => {
        if (consoleScrollAreaRef.current) {
            // Find the viewport element inside the ScrollArea
            const viewport = consoleScrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')!;
            if (viewport) {
                viewport.scrollTo({
                    top: viewport.scrollHeight,
                    behavior: 'smooth'
                });
            }
        }
    }, [consoleMessages]);

    // Handle WebSocket messages between client and server iframes
    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            type MessageData = {
                type?: string;
                url?: string;
                payload?: unknown;
                clientId?: string;
            };
            const data = event.data as MessageData | undefined;
            
            // Check if message is from server iframe
            const isFromServer = serverIframeRef.current?.contentWindow === event.source;
            
            // Check if message is from a client iframe and find its clientId
            let isFromClient = false;
            let clientId: string | null = null;
            clientIframeRefs.current.forEach((iframe, id) => {
                if (iframe.contentWindow === event.source) {
                    isFromClient = true;
                    clientId = id;
                }
            });
            
            // Client trying to connect to server
            if (data?.type === "BROWSER_WS_CONNECT" && isFromClient && event.source && clientId) {
                // Store the mapping of client window to clientId
                clientWindowMap.current.set(event.source as Window, clientId);
                // Forward to server iframe with clientId
                serverIframeRef.current?.contentWindow?.postMessage({
                    type: "BROWSER_WS_CONNECT",
                    url: data.url!,
                    clientId: clientId
                }, "*");
                
                // Immediately send OPEN confirmation to the client
                // (The server doesn't send this automatically, so we do it here)
                setTimeout(() => {
                    if (event.source) {
                        (event.source as Window).postMessage({
                            type: "BROWSER_WS_SERVER_OPEN"
                        }, "*");
                    }
                }, 0);
            }
            
            // Client sending message to server
            if (data?.type === "BROWSER_WS_MESSAGE" && isFromClient && clientId) {
                // Forward to server iframe with clientId
                serverIframeRef.current?.contentWindow?.postMessage({
                    type: "BROWSER_WS_MESSAGE",
                    payload: data.payload,
                    clientId: clientId
                }, "*");
            }
            
            // Server sending message to clients
            // When server sends, it sends to parent (because parent is the "client" from server's perspective)
            // If clientId is provided, route to that specific client; otherwise broadcast to all
            if (data?.type === "BROWSER_WS_SERVER_SEND" && isFromServer) {
                if (data?.clientId) {
                    // Route to specific client
                    const targetIframe = clientIframeRefs.current.get(data.clientId);
                    if (targetIframe?.contentWindow) {
                        targetIframe.contentWindow.postMessage({
                            type: "BROWSER_WS_SERVER_SEND",
                            payload: data.payload
                        }, "*");
                    }
                } else {
                    // Broadcast to all client iframes (fallback for messages without clientId)
                    clientIframeRefs.current.forEach((iframe) => {
                        if (iframe.contentWindow) {
                            iframe.contentWindow.postMessage({
                                type: "BROWSER_WS_SERVER_SEND",
                                payload: data.payload
                            }, "*");
                        }
                    });
                }
            }
            
            // Client disconnecting
            if (data?.type === "BROWSER_WS_CLOSE" && isFromClient && clientId) {
                // Forward to server iframe with clientId
                serverIframeRef.current?.contentWindow?.postMessage({
                    type: "BROWSER_WS_CLOSE",
                    clientId: clientId
                }, "*");
                // Remove from mapping
                if (event.source) {
                    clientWindowMap.current.delete(event.source as Window);
                }
            }
            
            // Server sending CLOSE to client
            if (data?.type === "BROWSER_WS_SERVER_CLOSE" && isFromServer) {
                if (data?.clientId) {
                    // Route to specific client
                    const targetIframe = clientIframeRefs.current.get(data.clientId);
                    if (targetIframe?.contentWindow) {
                        targetIframe.contentWindow.postMessage({
                            type: "BROWSER_WS_SERVER_CLOSE"
                        }, "*");
                    }
                } else {
                    // Broadcast to all clients (fallback for messages without clientId)
                    clientIframeRefs.current.forEach((iframe) => {
                        if (iframe.contentWindow) {
                            iframe.contentWindow.postMessage({
                                type: "BROWSER_WS_SERVER_CLOSE"
                            }, "*");
                        }
                    });
                }
            }
            
            // Server console log messages
            if (data?.type === "SERVER_CONSOLE_LOG" && isFromServer) {
                setConsoleMessages(prev => [...prev, data.payload as string]);
            }

            // Server node log messages - store last 21 executions per triggerId
            if (data?.type === "SERVER_NODE_LOG" && isFromServer) {
                const logEntry = data.payload as { id: string, depth: number, triggerId: string, run: number };
                setServerNodeLog(prev => {
                    const newMap = new Map(prev);
                    const triggerId = logEntry.triggerId;
                    const run = logEntry.run;
                    
                    // Get or create executions array for this triggerId
                    let executions = newMap.get(triggerId) ?? [];
                    
                    // Find the execution with matching run number
                    let currentExecution = executions.find(exec => exec.length > 0 && exec[0]!.run === run);
                    
                    if (!currentExecution) {
                        // New execution - create a new array
                        currentExecution = [logEntry];
                        executions.push(currentExecution);
                    } else {
                        // Part of existing execution - add the node
                        currentExecution.push(logEntry);
                    }
                    
                    // Keep only last 21 executions per triggerId (sorted by run number)
                    executions.sort((a, b) => {
                        const runA = a.length > 0 ? a[0]!.run : 0;
                        const runB = b.length > 0 ? b[0]!.run : 0;
                        return runA - runB;
                    });
                    
                    if (executions.length > 21) {
                        executions = executions.slice(-21);
                    }
                    
                    newMap.set(triggerId, executions);
                    return newMap;
                });
            }

            // Server paused message
            if (data?.type === "PAUSED" && isFromServer) {
                const pausedData = data.payload as { nodeId: string; triggerId: string; depth: number };
                setIsPaused(true);
                setPausedNodeInfo(pausedData);
            }
        };
        
        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, []);

    // Function to ensure all codes are loaded
    const ensureCodesLoaded = useCallback(async () => {
        // Get all codes that haven't been loaded yet (code === null)
        const codesToLoad = Object.entries(state.codes)
            .filter(([_, code]) => code && code.code === null && code.url)
            .map(([uuid, _]) => uuid);
        
        // Load all codes that need loading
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
            setIsLoading(true);
            
            // First, stop any existing game to clean up
            setClientIframes([]);
            setConsoleMessages([]);
            if (serverIframeRef.current) {
                const serverDoc = serverIframeRef.current.contentDocument;
                if (serverDoc) {
                    serverDoc.open();
                    serverDoc.write("");
                    serverDoc.close();
                }
            }

            // Ensure all codes are loaded
            await ensureCodesLoaded();

            // Get all workspace nodes
            const workspaceNodes = Object.values(state.nodes);

            // Convert codes record to Map
            const codesMap = new Map<string, string>();
            Object.entries(state.codes).forEach(([uuid, code]) => {
                if (code?.code) {
                    codesMap.set(uuid, code.code);
                }
            });

            // Recompile the code every time
            const { frontendCode, backendCode } = compile(
                workspaceNodes,
                codesMap,
                state.gameId
            );

            // Recreate the server iframe with fresh compiled code
            if (serverIframeRef.current) {
                const serverDoc = serverIframeRef.current.contentDocument;
                if (serverDoc) {
                    serverDoc.open();
                    serverDoc.write(backendCode);
                    serverDoc.close();
                }
            }

            // Set isRunning and create client iframes
            setIsRunning(true);
            setIsLoading(false);
            
            // Create the first client iframe
            const firstClientId = crypto.randomUUID();
            setClientIframes([firstClientId]);

            // Wait for client iframe to be created in the DOM
            setTimeout(() => {
                // Load client iframe with fresh compiled code
                const iframe = clientIframeRefs.current.get(firstClientId);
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
            
            // Error handling - silently fail
            setIsLoading(false);
        }
    }, [ensureCodesLoaded, state.nodes, state.codes, state.gameId]);

    // Function to stop the game
    const stopGame = useCallback(() => {
        // Dispose of all client iframes - clear their content and remove from refs
        clientIframeRefs.current.forEach((iframe) => {
            if (iframe) {
                try {
                    // Try to close any WebSocket connections
                    if (iframe.contentWindow) {
                        iframe.contentWindow.postMessage({ type: "BROWSER_WS_CLOSE" }, "*");
                    }
                } catch {
                    // Ignore errors
                }
                // Clear the iframe content by setting src to about:blank
                // This fully stops JavaScript execution
                try {
                    iframe.src = "about:blank";
                } catch {
                    // Fallback: try to clear content directly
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
        
        // Clear the client iframes refs map
        clientIframeRefs.current.clear();
        
        // Clear client iframes from state (this will remove them from DOM)
        setClientIframes([]);
        
        // Dispose of server iframe - clear its content
        if (serverIframeRef.current) {
            try {
                // Set src to about:blank to fully stop execution
                serverIframeRef.current.src = "about:blank";
            } catch {
                // Fallback: try to clear content directly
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

        // Clear client window mapping
        clientWindowMap.current.clear();

        // Clear console messages
        setConsoleMessages([]);

        // Clear workflow log
        setServerNodeLog(new Map());
        setSelectedTriggerId(null);

        setIsPaused(false);
        setPausedNodeInfo(null);
        setIsRunning(false);
    }, []);

    // Function to add another client
    const addClient = useCallback(() => {
        const newClientId = crypto.randomUUID();
        setClientIframes(prev => [...prev, newClientId]);

        // Get the compiled frontend code
        const workspaceNodes = Object.values(state.nodes);
        const codesMap = new Map<string, string>();
        Object.entries(state.codes).forEach(([uuid, code]) => {
            if (code?.code) {
                codesMap.set(uuid, code.code);
            }
        });

        const { frontendCode } = compile(
            workspaceNodes,
            codesMap,
            state.gameId
        );

        // Wait a bit for the iframe to be created
        setTimeout(() => {
            const iframe = clientIframeRefs.current.get(newClientId);
            if (iframe) {
                const clientDoc = iframe.contentDocument;
                if (clientDoc) {
                    clientDoc.open();
                    clientDoc.write(frontendCode);
                    clientDoc.close();
                }
            }
        }, 100);
    }, [state.nodes, state.codes, state.gameId]);

    const removeClient = useCallback((clientId: string) => {
        setClientIframes(prev => prev.filter(id => id !== clientId));
    }, []);

    // Handle console input submission
    const handleConsoleInput = useCallback((value: string) => {
        if (!value.trim() || !isRunning) return;
        
        const trimmedValue = value.trim();
        
        // Add user input to console messages
        setConsoleMessages(prev => [...prev, `> ${trimmedValue}`]);
        
        // Add to history (avoid duplicates if same as last command)
        setConsoleHistory(prev => {
            if (prev.length === 0 || prev[prev.length - 1] !== trimmedValue) {
                return [...prev, trimmedValue];
            }
            return prev;
        });
        
        // Reset history index
        setHistoryIndex(-1);
        
        // Send command to server
        serverIframeRef.current?.contentWindow?.postMessage({
            type: "CONSOLE_INPUT",
            command: trimmedValue
        }, "*");
        
        // Clear input
        setConsoleInput("");
    }, [isRunning]);

    // Handle arrow up - navigate to previous history item
    const handleArrowUp = useCallback(() => {
        if (consoleHistory.length === 0) return;
        
        setHistoryIndex(prev => {
            const newIndex = prev === -1 ? consoleHistory.length - 1 : Math.max(0, prev - 1);
            const historyItem = consoleHistory[newIndex];
            if (historyItem !== undefined) {
                setConsoleInput(historyItem);
            }
            return newIndex;
        });
    }, [consoleHistory]);

    // Handle arrow down - navigate to next history item
    const handleArrowDown = useCallback(() => {
        if (consoleHistory.length === 0 || historyIndex === -1) return;
        
        setHistoryIndex(prev => {
            if (prev >= consoleHistory.length - 1) {
                setConsoleInput("");
                return -1;
            }
            const newIndex = prev + 1;
            const historyItem = consoleHistory[newIndex];
            if (historyItem !== undefined) {
                setConsoleInput(historyItem);
            }
            return newIndex;
        });
    }, [consoleHistory, historyIndex]);

    // Helper function to format trigger condition details
    const formatTriggerDetails = useCallback((initiatorNode: WorkspaceNode<"trigger" | "receiver">): string => {
        if (initiatorNode.nodeType === "trigger") {
            const condition = (initiatorNode as WorkspaceNode<"trigger">).node.condition;
            if (!condition) return "No condition";

            const formatCondition = (cond: typeof condition): string => {
                if (!cond) return "";
                
                // Get node name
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
                
                // Add AND/OR conditions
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

    // Get unique initiators (triggers/receivers) from serverNodeLog
    const uniqueInitiators = useMemo(() => {
        const initiatorArray: Array<{ initiatorId: string; run: number; executionCount: number }> = [];
        
        // Iterate through the Map to get each triggerId and its executions
        serverNodeLog.forEach((executions, triggerId) => {
            if (executions.length > 0) {
                // Get the latest run number from the most recent execution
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
        
        // Sort by most recent execution (newest first) - using run number as proxy
        return initiatorArray.sort((a, b) => b.run - a.run);
    }, [serverNodeLog]);

    // Get nodes filtered by selected initiator - show all executions flattened, in order
    const filteredNodes = useMemo(() => {
        if (selectedTriggerId === null) {
            return [];
        }
        const executions = serverNodeLog.get(selectedTriggerId) ?? [];
        // Flatten all executions in order (newest execution first, but nodes within each execution in order)
        const allNodes: Array<{ id: string, depth: number, triggerId: string, run: number }> = [];
        // Reverse executions so newest is first, but keep nodes within each execution in order
        for (let i = executions.length - 1; i >= 0; i--) {
            allNodes.push(...executions[i]!);
        }
        return allNodes;
    }, [serverNodeLog, selectedTriggerId]);

    // Reset displayed node count when selected trigger changes
    useEffect(() => {
        setDisplayedNodeCount(100);
    }, [selectedTriggerId]);

    // Function to pause workflows
    const pauseWorkflows = useCallback(() => {
        serverIframeRef.current?.contentWindow?.postMessage({
            type: "PAUSE"
        }, "*");
    }, []);

    // Function to continue workflows
    const continueWorkflows = useCallback(() => {
        serverIframeRef.current?.contentWindow?.postMessage({
            type: "MULTYX_CONTINUE"
        }, "*");
        setIsPaused(false);
        setPausedNodeInfo(null);
    }, []);

    // Function to step to next workflow node
    const stepWorkflow = useCallback(() => {
        serverIframeRef.current?.contentWindow?.postMessage({
            type: "MULTYX_STEP"
        }, "*");
    }, []);

    return (
        <div className="h-full flex flex-col bg-m-white dark:bg-slate-900">
            {/* Header with Run/Stop button */}
            <div className="flex items-center justify-between p-4 border-b border-m-primary/50">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Game Tester
                </h2>
                <div className="flex items-center gap-2">
                    {!isRunning ? (
                        <Button
                            onClick={runGame}
                            disabled={isLoading}
                            className="bg-green-500 hover:bg-green-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Play className="w-4 h-4 mr-2" />
                            {isLoading ? "Loading..." : "Run Game Tester"}
                        </Button>
                    ) : (
                        <>
                            {!isPaused ? (
                                <Button
                                    onClick={pauseWorkflows}
                                    className="bg-yellow-500 hover:bg-yellow-600 text-white"
                                    size="icon"
                                >
                                    <Pause className="w-4 h-4" />
                                </Button>
                            ) : (
                                <>
                                    {pausedNodeInfo && (() => {
                                        const node = state.nodes[pausedNodeInfo.nodeId];
                                        if (!node) return null;
                                        const nodeInfo = getNodeInfo(node.nodeType);
                                        const NodeIcon = nodeInfo.icon;
                                        return (
                                            <Badge className={`${nodeInfo.bgColor} ${nodeInfo.borderColor} border-2 text-white flex items-center gap-1.5 px-2 py-1`}>
                                                <NodeIcon className={`w-3 h-3 ${nodeInfo.iconColor ?? ""}`} />
                                                <span className="text-xs font-header">{node.nodeName}</span>
                                            </Badge>
                                        );
                                    })()}
                                    <Button
                                        onClick={continueWorkflows}
                                        className="bg-green-500 hover:bg-green-600 text-white"
                                        size="icon"
                                    >
                                        <Play className="w-4 h-4" />
                                    </Button>
                                    <Button
                                        onClick={stepWorkflow}
                                        className="bg-blue-500 hover:bg-blue-600 text-white"
                                        size="icon"
                                    >
                                        <StepForward className="w-4 h-4" />
                                    </Button>
                                </>
                            )}
                            <Separator orientation="vertical" className="h-6" />
                            <Button
                                onClick={stopGame}
                                className="bg-red-500 hover:bg-red-600 text-white"
                                size="icon"
                            >
                                <StopCircle className="w-4 h-4" />
                            </Button>
                        </>
                    )}
                </div>
            </div>

            {/* Hidden server iframe - always rendered so it's available */}
            <iframe
                ref={serverIframeRef}
                className="hidden"
                title="Game Server"
            />

            {/* Content area */}
            <div className="flex-1 h-full">
                {!isRunning ? (
                    <div className="flex items-center justify-center h-full">
                        <div className="text-center text-slate-600 dark:text-slate-400">
                            <p className="text-lg mb-2">Click &quot;Run Game Tester&quot; to start testing your game</p>
                            <p className="text-sm">This will compile your game and run it in an isolated environment</p>
                        </div>
                    </div>
                ) : (
                    <ResizablePanelGroup direction="vertical" className="w-full h-full">
                        {/* Client iframes - horizontal scrollable */}
                        <ResizablePanel>
                            <ScrollArea className="w-full p-4 h-full">
                                <div className="flex gap-4 pb-4">
                                    {clientIframes.map(clientId => (
                                        <div key={clientId} className="w-[512px] flex flex-col gap-0 bg-slate-300 dark:bg-m-primary-dark/70 shadow-lg dark:shadow-slate-800">
                                            <div className="p-2 text-slate-500 dark:text-white font-header w-full flex items-center">
                                                <h2 className="mr-auto px-4">Client {clientIframes.indexOf(clientId) + 1}</h2>
                                                <Button className="ml-auto group bg-transparent hover:bg-transparent p-1 shadow-none" onClick={() => removeClient(clientId)}>
                                                    <X className="w-4 h-4 group-hover:text-red-600 transition-colors duration-200" />
                                                </Button>
                                            </div>
                                            <div className="overflow-hidden h-[288px] w-[512px]">
                                                <iframe
                                                    ref={(el) => {
                                                        if (el) {
                                                            clientIframeRefs.current.set(clientId, el);
                                                        } else {
                                                            clientIframeRefs.current.delete(clientId);
                                                        }
                                                    }}
                                                    className="bg-white w-[1280px] h-[720px] transform scale-[0.4] origin-top-left"
                                                    title={`Game Client ${clientIframes.indexOf(clientId) + 1}`}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                    
                                    {/* Add Another Client button - inline */}
                                    <div className="flex-shrink-0 flex items-center">
                                        <Button
                                            onClick={addClient}
                                            variant="outline"
                                            className="h-full w-6 border-purple-500/50 text-purple-600 dark:text-purple-400 hover:bg-purple-500/10"
                                        >
                                            +
                                        </Button>
                                    </div>
                                </div>
                                <ScrollBar orientation="horizontal" height="h-1" />
                            </ScrollArea>
                        </ResizablePanel>

                        <ResizableHandle className="h-2" />

                        {/* Server Console with Tabs */}
                        <ResizablePanel minSize={0}>
                            <div className="w-full h-full flex flex-col">
                                <Tabs defaultValue="server-console" className="w-full h-full flex flex-col">
                                    <TabsList className="w-full rounded-none flex bg-slate-300 dark:bg-m-primary-dark/70 flex-shrink-0">
                                        <TabsTrigger value="server-console" className="flex-1">Server Console</TabsTrigger>
                                        <TabsTrigger value="workflow-log" className="flex-1">Workflow Log</TabsTrigger>
                                    </TabsList>
                                    <div className="flex-1 overflow-hidden flex flex-col min-h-0">
                                        <TabsContent value="server-console" className="mt-0 overflow-hidden flex flex-col data-[state=active]:flex-1">
                                            <div className="overflow-hidden text-green-400 font-mono text-sm border border-slate-800 dark:bg-m-primary-dark/10 flex flex-col h-full">
                                                <div className="flex flex-col justify-end h-full">
                                                    <ScrollArea ref={consoleScrollAreaRef} className="flex-1 max-h-full">
                                                        <div className="p-2">
                                                            {consoleMessages.length === 0 ? (
                                                                <div className="text-slate-500 italic">No console output yet...</div>
                                                            ) : (
                                                                consoleMessages.map((message, index) => (
                                                                    <div key={index} className="mb-1">
                                                                        {message}
                                                                    </div>
                                                                ))
                                                            )}
                                                        </div>
                                                        <ScrollBar orientation="vertical" width="w-1" />
                                                    </ScrollArea>
                                                    <div className="border-t-2 border-slate-700 bg-slate-900 mt-auto">
                                                        <SingleLineCodeEditor
                                                            value={consoleInput}
                                                            language="js"
                                                            onChange={setConsoleInput}
                                                            allowedNodeIds={Object.entries(state.nodes).filter(([_, node]) => node.nodeType !== "client").map(([uuid, _]) => uuid)}
                                                            nodesMap={state.nodes}
                                                            className="bg-slate-800"
                                                            onEnter={() => handleConsoleInput(consoleInput)}
                                                            onArrowUp={handleArrowUp}
                                                            onArrowDown={handleArrowDown}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </TabsContent>
                                        <TabsContent value="workflow-log" className="mt-0 overflow-hidden flex flex-col bg-gray-200 dark:bg-gray-800 data-[state=active]:flex-1">
                                            <div className="border-2 border-blue-500/30 overflow-hidden shadow-lg bg-slate-900 text-green-400 font-mono text-sm h-full flex flex-col">
                                                {selectedTriggerId === null ? (
                                                    /* Initiators List */
                                                    <ScrollArea className="flex-1 p-4">
                                                        {uniqueInitiators.length === 0 ? (
                                                            <div className="text-slate-500 italic">No workflow initiators executed yet...</div>
                                                        ) : (
                                                            <div className="flex flex-col gap-2">
                                                                 {uniqueInitiators.map(({ initiatorId, run, executionCount }: { initiatorId: string; run: number; executionCount: number }) => {
                                                                     const initiatorNode = state.nodes[initiatorId];
                                                                     if (!initiatorNode || (initiatorNode.nodeType !== "trigger" && initiatorNode.nodeType !== "receiver")) return null;
                                                                     
                                                                     const initiatorInfo = getNodeInfo(initiatorNode.nodeType);
                                                                     const InitiatorIcon = initiatorInfo.icon;
                                                                     const details = formatTriggerDetails(initiatorNode as WorkspaceNode<"trigger" | "receiver">);
                                                                     const executions = serverNodeLog.get(initiatorId) ?? [];
                                                                     const totalNodeCount = executions.reduce((sum, exec) => sum + exec.length, 0);
                                                                     const instanceText = executionCount === 21 ? "20+ instances" : `${executionCount} instance${executionCount !== 1 ? "s" : ""}`;
                                                                     
                                                                     return (
                                                                         <div
                                                                             key={initiatorId}
                                                                             onClick={() => setSelectedTriggerId(initiatorId)}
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
                                                        <ScrollBar orientation="vertical" width="w-1" />
                                                    </ScrollArea>
                                                ) : (
                                                    /* Workflow Nodes for Selected Initiator */
                                                    <div className="flex flex-col h-full">
                                                        <div className="border-b border-slate-700 p-2 flex items-center gap-2">
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => setSelectedTriggerId(null)}
                                                                className="flex-shrink-0 text-xs h-7"
                                                            >
                                                                ← Back
                                                            </Button>
                                                            {(() => {
                                                                const initiatorNode = state.nodes[selectedTriggerId];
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
                                                                        {filteredNodes.slice(0, displayedNodeCount).map(({ id, depth, run }: { id: string; depth: number; run: number }, index: number) => {
                                                                            const node = state.nodes[id];
                                                                            if(!node) return <div key={index} className="mb-1 h-6 w-18 bg-gray-500/50 text-gray-500">Unknown</div>;
                                                                            const nodeInfo = getNodeInfo(node.nodeType);
                                                                            const NodeIcon = nodeInfo.icon;
                                                                            return (
                                                                                <div 
                                                                                    key={index} 
                                                                                    className={`mb-1 text-white font-header rounded-lg border-2 ${nodeInfo.borderColor} ${nodeInfo.bgColor} px-2 py-1 flex items-center gap-2`}
                                                                                    style={{ marginLeft: `${depth * 18}px` }}
                                                                                >
                                                                                    <NodeIcon className={`w-4 h-4 ${nodeInfo.iconColor ?? ""}`} />
                                                                                    <span>{node.nodeName}</span>
                                                                                    <span className="text-xs opacity-60 ml-auto">Run: {run}</span>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                    {filteredNodes.length > displayedNodeCount && (
                                                                        <div className="mt-4 flex justify-center">
                                                                            <Button
                                                                                variant="outline"
                                                                                size="sm"
                                                                                onClick={() => setDisplayedNodeCount(prev => prev + 100)}
                                                                                className="text-xs"
                                                                            >
                                                                                Load More ({filteredNodes.length - displayedNodeCount} remaining)
                                                                            </Button>
                                                                        </div>
                                                                    )}
                                                                </>
                                                            )}
                                                            <ScrollBar orientation="vertical" width="w-1" />
                                                        </ScrollArea>
                                                    </div>
                                                )}
                                            </div>
                                        </TabsContent>
                                    </div>
                                </Tabs>
                            </div>
                        </ResizablePanel>
                    </ResizablePanelGroup>
                )}
            </div>
        </div>
    );
}

