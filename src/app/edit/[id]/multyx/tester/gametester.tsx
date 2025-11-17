"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Button } from "~/app/components/ui/button";
import { Play, StopCircle } from "lucide-react";
import { useEditor } from "../reducer/provider";
import compile from "./compiler/index";

export default function GameTester() {
    const { state, editor } = useEditor();
    const [isRunning, setIsRunning] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [clientIframes, setClientIframes] = useState<string[]>([]);
    const [consoleMessages, setConsoleMessages] = useState<string[]>([]);
    const serverIframeRef = useRef<HTMLIFrameElement>(null);
    const clientIframeRefs = useRef<Map<string, HTMLIFrameElement>>(new Map());
    // Map to track which client window corresponds to which client ID
    const clientWindowMap = useRef<Map<Window, string>>(new Map());
    const consoleEndRef = useRef<HTMLDivElement>(null);

    // Auto-scroll console to bottom when new messages arrive
    useEffect(() => {
        consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [consoleMessages]);

    // Handle WebSocket messages between client and server iframes
    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            const data = event.data;
            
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
                    url: data.url,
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
                setConsoleMessages(prev => [...prev, data.payload]);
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
                if (code && code.code) {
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
        } catch (error) {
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
                } catch (e) {
                    // Ignore errors
                }
                // Clear the iframe content by setting src to about:blank
                // This fully stops JavaScript execution
                try {
                    iframe.src = "about:blank";
                } catch (e) {
                    // Fallback: try to clear content directly
                    try {
                        const doc = iframe.contentDocument;
                        if (doc) {
                            doc.open();
                            doc.write("");
                            doc.close();
                        }
                    } catch (e2) {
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
            } catch (e) {
                // Fallback: try to clear content directly
                try {
                    const serverDoc = serverIframeRef.current.contentDocument;
                    if (serverDoc) {
                        serverDoc.open();
                        serverDoc.write("");
                        serverDoc.close();
                    }
                } catch (e2) {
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
            if (code && code.code) {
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
                            <p className="text-lg mb-2">Click "Run Game Tester" to start testing your game</p>
                            <p className="text-sm">This will compile your game and run it in an isolated environment</p>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Client iframes - horizontal scrollable */}
                        <div className="w-full">
                            <div className="mb-2 text-sm text-slate-600 dark:text-slate-400">
                                Clients
                            </div>
                            <div className="flex gap-4 overflow-x-auto pb-4" style={{ scrollbarWidth: 'thin' }}>
                                {clientIframes.map((clientId) => (
                                    <div key={clientId} className="flex-shrink-0" style={{ width: "640px" }}>
                                        <div className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                                            Client {clientIframes.indexOf(clientId) + 1}
                                        </div>
                                        <div className="border-2 border-purple-500/30 rounded-lg overflow-hidden shadow-lg">
                                            <iframe
                                                ref={(el) => {
                                                    if (el) {
                                                        clientIframeRefs.current.set(clientId, el);
                                                    } else {
                                                        clientIframeRefs.current.delete(clientId);
                                                    }
                                                }}
                                                className="bg-white"
                                                style={{
                                                    width: "640px",
                                                    height: "360px", // 16:9 aspect ratio (640x360)
                                                }}
                                                title={`Game Client ${clientIframes.indexOf(clientId) + 1}`}
                                            />
                                        </div>
                                    </div>
                                ))}
                                
                                {/* Add Another Client button - inline */}
                                <div className="flex-shrink-0 flex items-center" style={{ width: "200px" }}>
                                    <Button
                                        onClick={addClient}
                                        variant="outline"
                                        className="w-full border-purple-500/50 text-purple-600 dark:text-purple-400 hover:bg-purple-500/10"
                                    >
                                        Add Client +
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Server Console */}
                        <div className="w-full">
                            <div className="mb-2 text-sm text-slate-600 dark:text-slate-400">
                                Server Console
                            </div>
                            <div className="border-2 border-blue-500/30 rounded-lg overflow-hidden shadow-lg bg-slate-900 text-green-400 font-mono text-sm">
                                <div className="h-64 overflow-y-auto p-4" style={{ scrollbarWidth: 'thin' }}>
                                    {consoleMessages.length === 0 ? (
                                        <div className="text-slate-500 italic">No console output yet...</div>
                                    ) : (
                                        consoleMessages.map((message, index) => (
                                            <div key={index} className="mb-1">
                                                {message}
                                            </div>
                                        ))
                                    )}
                                    <div ref={consoleEndRef} />
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

