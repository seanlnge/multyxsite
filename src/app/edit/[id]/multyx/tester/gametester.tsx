"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Button } from "~/app/components/ui/button";
import { Play, StopCircle, X } from "lucide-react";
import { useEditor } from "../reducer/provider";
import compile from "./compiler/index";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "~/app/components/ui/tabs";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";

export default function GameTester() {
    const { state, editor } = useEditor();
    const [isRunning, setIsRunning] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [clientIframes, setClientIframes] = useState<string[]>([]);
    const [consoleMessages, setConsoleMessages] = useState<string[]>([]);
    const [consoleInput, setConsoleInput] = useState<string>("");
    const [consoleHistory, setConsoleHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState<number>(-1);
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

    return (
        <div className="h-full flex flex-col bg-m-white dark:bg-slate-900">
            {/* Header with Run/Stop button */}
            <div className="flex items-center justify-between p-4 border-b border-m-primary/50">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Game Tester
                </h2>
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
                    <Button
                        onClick={stopGame}
                        className="bg-red-500 hover:bg-red-600 text-white"
                    >
                        <StopCircle className="w-4 h-4 mr-2" />
                        Stop Game Tester
                    </Button>
                )}
            </div>

            {/* Hidden server iframe - always rendered so it's available */}
            <iframe
                ref={serverIframeRef}
                className="hidden"
                title="Game Server"
            />

            {/* Content area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {!isRunning ? (
                    <div className="flex items-center justify-center h-full">
                        <div className="text-center text-slate-600 dark:text-slate-400">
                            <p className="text-lg mb-2">Click &quot;Run Game Tester&quot; to start testing your game</p>
                            <p className="text-sm">This will compile your game and run it in an isolated environment</p>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Client iframes - horizontal scrollable */}
                        <div className="w-full">
                            <ScrollArea className="w-full">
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
                                    <div className="flex-shrink-0 flex items-center w-[200px]">
                                        <Button
                                            onClick={addClient}
                                            variant="outline"
                                            className="w-full border-purple-500/50 text-purple-600 dark:text-purple-400 hover:bg-purple-500/10"
                                        >
                                            Add Client +
                                        </Button>
                                    </div>
                                </div>
                                <ScrollBar orientation="horizontal" height="h-1" />
                            </ScrollArea>
                        </div>

                        {/* Server Console with Tabs */}
                        <div className="w-full rounded-lg overflow-hidden">
                            <Tabs defaultValue="server-console" className="w-full">
                                <TabsList className="w-full rounded-none flex bg-slate-300 dark:bg-m-primary-dark/70">
                                    <TabsTrigger value="server-console" className="flex-1">Server Console</TabsTrigger>
                                    <TabsTrigger value="workflow-log" className="flex-1">Workflow Log</TabsTrigger>
                                </TabsList>
                                <TabsContent value="server-console" className="mt-0">
                                    <div className="rounded-b-lg overflow-hidden text-green-400 font-mono text-sm border border-slate-800 dark:bg-m-primary-dark/10 flex flex-col h-96">
                                        <ScrollArea ref={consoleScrollAreaRef} className="p-4 flex-1">
                                            {consoleMessages.length === 0 ? (
                                                <div className="text-slate-500 italic">No console output yet...</div>
                                            ) : (
                                                consoleMessages.map((message, index) => (
                                                    <div key={index} className="mb-1">
                                                        {message}
                                                    </div>
                                                ))
                                            )}
                                            <ScrollBar orientation="vertical" width="w-1" />
                                        </ScrollArea>
                                        <div className="border-t border-slate-700 p-2 bg-slate-900">
                                            <SingleLineCodeEditor
                                                value={consoleInput}
                                                language="js"
                                                onChange={setConsoleInput}
                                                allowedNodeIds={[]}
                                                nodesMap={state.nodes}
                                                className="bg-slate-800"
                                                onEnter={() => handleConsoleInput(consoleInput)}
                                                onArrowUp={handleArrowUp}
                                                onArrowDown={handleArrowDown}
                                            />
                                        </div>
                                    </div>
                                </TabsContent>
                                <TabsContent value="workflow-log" className="mt-0 bg-gray-200 dark:bg-gray-800">
                                    <div className="border-2 border-blue-500/30 rounded-b-lg overflow-hidden shadow-lg bg-slate-900 text-green-400 font-mono text-sm">
                                        <ScrollArea className="h-64 overflow-y-auto p-4">
                                            <div className="text-slate-500 italic">No workflow log yet...</div>
                                            <ScrollBar orientation="vertical" width="w-1" />
                                        </ScrollArea>
                                    </div>
                                </TabsContent>
                            </Tabs>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

