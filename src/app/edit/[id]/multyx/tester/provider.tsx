"use client";

import { createContext, useContext, useState, useRef, useEffect, useCallback } from "react";
import type { ReactNode, RefObject } from "react";
import { useEditor } from "../reducer/provider";
import { isWorkflowInitiatorNodeType } from "../utils";

// Types for the tester state
export type PausedNodeInfo = { nodeId: string; triggerId: string; depth: number, parentId: string };
export type ServerNodeLogEntry = { id: string; depth: number; triggerId: string; parentId: string; run: number };
export type ServerNodeLog = Map<string, Array<Array<ServerNodeLogEntry>>>;
export type RuntimeError = { 
    message: string; 
    stack?: string; 
    source?: string; 
    lineno?: number; 
    colno?: number; 
    timestamp: number 
};

// Context type
type TesterContextType = {
    // State
    isPaused: boolean;
    pausedNodeInfo: PausedNodeInfo | null;
    clientIframes: string[];
    consoleMessages: string[];
    consoleInput: string;
    consoleHistory: string[];
    serverNodeLog: ServerNodeLog;
    historyIndex: number;
    selectedTriggerId: string | null;
    displayedNodeCount: number;
    clientDisplayOpen: boolean;
    runtimeErrors: RuntimeError[];
    
    // Refs
    serverIframeRef: RefObject<HTMLIFrameElement>;
    clientIframeRefs: RefObject<Map<string, HTMLIFrameElement>>;
    clientWindowMap: RefObject<Map<Window, string>>;
    consoleScrollAreaRef: RefObject<HTMLDivElement>;
    
    // Methods
    setIsPaused: (isPaused: boolean) => void;
    setPausedNodeInfo: (info: PausedNodeInfo | null) => void;
    setClientIframes: (iframes: string[] | ((prev: string[]) => string[])) => void;
    addConsoleMessage: (message: string) => void;
    clearConsole: () => void;
    setConsoleInput: (input: string) => void;
    addToConsoleHistory: (command: string) => void;
    setHistoryIndex: (index: number | ((prev: number) => number)) => void;
    setSelectedTriggerId: (id: string | null) => void;
    setDisplayedNodeCount: (count: number | ((prev: number) => number)) => void;
    clearServerNodeLog: () => void;
    handleConsoleSubmit: (value: string, isRunning: boolean) => void;
    handleArrowUp: () => void;
    handleArrowDown: () => void;
    setClientDisplayOpen: (open: boolean) => void;
    addRuntimeError: (error: RuntimeError) => void;
    clearRuntimeErrors: () => void;
    refreshClient: (clientId: string, frontendCode: string) => void;
    refreshAllClients: (frontendCode: string) => void;
};

const TesterContext = createContext<TesterContextType | undefined>(undefined);

// Provider component
export function TesterProvider({ children }: { children: ReactNode }) {
    const { state } = useEditor();
    
    // State
    const [isPaused, setIsPaused] = useState(false);
    const [pausedNodeInfo, setPausedNodeInfo] = useState<PausedNodeInfo | null>(null);
    const [clientIframes, setClientIframes] = useState<string[]>([]);
    const [consoleMessages, setConsoleMessages] = useState<string[]>([]);
    const [consoleInput, setConsoleInput] = useState<string>("");
    const [consoleHistory, setConsoleHistory] = useState<string[]>([]);
    const [serverNodeLog, setServerNodeLog] = useState<ServerNodeLog>(new Map());
    const [historyIndex, setHistoryIndex] = useState<number>(-1);
    const [selectedTriggerId, setSelectedTriggerId] = useState<string | null>(null);
    const [displayedNodeCount, setDisplayedNodeCount] = useState<number>(100);
    const [clientDisplayOpen, setClientDisplayOpen] = useState<boolean>(false);
    const [runtimeErrors, setRuntimeErrors] = useState<RuntimeError[]>([]);
    
    // Refs
    const serverIframeRef = useRef<HTMLIFrameElement>(null);
    const clientIframeRefs = useRef<Map<string, HTMLIFrameElement>>(new Map());
    const clientWindowMap = useRef<Map<Window, string>>(new Map());
    const consoleScrollAreaRef = useRef<HTMLDivElement>(null);
    
    // Methods
    const addConsoleMessage = useCallback((message: string) => {
        setConsoleMessages(prev => [...prev, message]);
    }, []);
    
    const clearConsole = useCallback(() => {
        setConsoleMessages([]);
    }, []);
    
    const addToConsoleHistory = useCallback((command: string) => {
        setConsoleHistory(prev => {
            if (prev.length === 0 || prev[prev.length - 1] !== command) {
                return [...prev, command];
            }
            return prev;
        });
    }, []);
    
    const clearServerNodeLog = useCallback(() => {
        setServerNodeLog(new Map());
    }, []);
    
    const addRuntimeError = useCallback((error: RuntimeError) => {
        setRuntimeErrors(prev => [...prev, error]);
    }, []);
    
    const clearRuntimeErrors = useCallback(() => {
        setRuntimeErrors([]);
    }, []);

    // Refresh a single client iframe by rewriting its content
    const refreshClient = useCallback((clientId: string, frontendCode: string) => {
        const iframe = clientIframeRefs.current?.get(clientId);
        if (!iframe) return;
        
        try {
            // Try using srcdoc first (more reliable for dynamic content)
            iframe.srcdoc = frontendCode;
        } catch {
            // Fallback to contentDocument method
            try {
                const clientDoc = iframe.contentDocument ?? iframe.contentWindow?.document;
                if (clientDoc) {
                    clientDoc.open();
                    clientDoc.write(frontendCode);
                    clientDoc.close();
                } else {
                    // Last resort: clear and retry
                    iframe.src = 'about:blank';
                    setTimeout(() => {
                        try {
                            const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
                            if (doc) {
                                doc.open();
                                doc.write(frontendCode);
                                doc.close();
                            }
                        } catch (e) {
                            console.error('Failed to refresh client iframe:', e);
                        }
                    }, 50);
                }
            } catch (e) {
                console.error('Error refreshing client iframe:', e);
            }
        }
    }, []);

    // Refresh all client iframes
    const refreshAllClients = useCallback((frontendCode: string) => {
        clientIframeRefs.current?.forEach((iframe) => {
            try {
                // Try using srcdoc first (more reliable for dynamic content)
                iframe.srcdoc = frontendCode;
            } catch {
                // Fallback to contentDocument method
                try {
                    const clientDoc = iframe.contentDocument ?? iframe.contentWindow?.document;
                    if (clientDoc) {
                        clientDoc.open();
                        clientDoc.write(frontendCode);
                        clientDoc.close();
                    } else {
                        // Last resort: clear and retry
                        iframe.src = 'about:blank';
                        setTimeout(() => {
                            try {
                                const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
                                if (doc) {
                                    doc.open();
                                    doc.write(frontendCode);
                                    doc.close();
                                }
                            } catch (e) {
                                console.error('Failed to refresh client iframe:', e);
                            }
                        }, 50);
                    }
                } catch (e) {
                    console.error('Error refreshing client iframe:', e);
                }
            }
        });
    }, []);
    
    // Handle console input submission
    const handleConsoleSubmit = useCallback((value: string, isRunning: boolean) => {
        if (!value.trim() || !isRunning) return;
        
        const trimmedValue = value.trim();
        
        // Add user input to console messages
        addConsoleMessage(`> ${trimmedValue}`);
        
        // Add to history
        addToConsoleHistory(trimmedValue);
        
        // Reset history index
        setHistoryIndex(-1);
        
        // Send command to server
        serverIframeRef.current?.contentWindow?.postMessage({
            type: "CONSOLE_INPUT",
            command: trimmedValue
        }, "*");
        
        // Clear input
        setConsoleInput("");
    }, [addConsoleMessage, addToConsoleHistory]);
    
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
    
    // Auto-scroll console to bottom when new messages arrive
    useEffect(() => {
        if (consoleScrollAreaRef.current) {
            // Find the viewport element inside the ScrollArea
            const viewport = consoleScrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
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

            if(data?.type === "IFRAME_RUNTIME_ERROR" && isFromServer) {
                // Extract error information from the message
                const errorData = data as { message: string; stack?: string } | undefined;
                const error: RuntimeError = {
                    message: errorData?.message ?? "Unknown runtime error",
                    stack: errorData?.stack,
                    timestamp: Date.now()
                };
                
                // Add error to runtime errors
                addRuntimeError(error);
                
                // Add error to console messages
                addConsoleMessage(`${error.message}`);
                if (error.stack) {
                    addConsoleMessage(`Stack trace: ${error.stack}`);
                }
            }
            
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
                addConsoleMessage(data.payload as string);
            }

            // Server node log messages - store last 21 executions per triggerId
            if (data?.type === "SERVER_NODE_LOG" && isFromServer) {
                const logEntry = data.payload as ServerNodeLogEntry;
                setServerNodeLog(prev => {
                    const newMap = new Map(prev);
                    const triggerId = logEntry.triggerId;
                    const run = logEntry.run;
                    
                    // Check if this node is a trigger or receiver
                    const node = state.nodes[logEntry.id];
                    const isInitiator = node && isWorkflowInitiatorNodeType(node.nodeType);
                    
                    // Get or create executions array for this triggerId
                    let executions = newMap.get(triggerId) ?? [];
                    
                    let currentExecution: Array<ServerNodeLogEntry> | undefined;
                    
                    if (isInitiator) {
                        // For trigger/receiver nodes, match by run number (create new execution if needed)
                        currentExecution = executions.find(exec => exec.length > 0 && exec[0]!.run === run);
                        
                        if (!currentExecution) {
                            // New execution - create a new array
                            currentExecution = [logEntry];
                            executions.push(currentExecution);
                        } else {
                            // Part of existing execution - add the node
                            currentExecution.push(logEntry);
                        }
                    } else {
                        // For non-initiator nodes, add to the newest execution (ignore run number)
                        if (executions.length > 0) {
                            // Get the newest execution (last one after sorting)
                            const sortedExecutions = [...executions].sort((a, b) => {
                                const runA = a.length > 0 ? a[0]!.run : 0;
                                const runB = b.length > 0 ? b[0]!.run : 0;
                                return runA - runB;
                            });
                            currentExecution = sortedExecutions[sortedExecutions.length - 1];
                            if (currentExecution) {
                                currentExecution.push(logEntry);
                            } else {
                                // Fallback: create new execution if somehow none exists
                                currentExecution = [logEntry];
                                executions.push(currentExecution);
                            }
                        } else {
                            // No executions yet, create a new one
                            currentExecution = [logEntry];
                            executions.push(currentExecution);
                        }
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
                const pausedData = data.payload as PausedNodeInfo;
                setIsPaused(true);
                setPausedNodeInfo(pausedData);
            }
        };
        
        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, [addConsoleMessage, addRuntimeError, state.nodes]);
    
    // Reset displayed node count when selected trigger changes
    useEffect(() => {
        setDisplayedNodeCount(100);
    }, [selectedTriggerId]);
    
    const value: TesterContextType = {
        // State
        isPaused,
        pausedNodeInfo,
        clientIframes,
        consoleMessages,
        consoleInput,
        consoleHistory,
        serverNodeLog,
        historyIndex,
        selectedTriggerId,
        displayedNodeCount,
        clientDisplayOpen,
        runtimeErrors,
        
        // Refs
        serverIframeRef,
        clientIframeRefs,
        clientWindowMap,
        consoleScrollAreaRef,
        
        // Methods
        setIsPaused,
        setPausedNodeInfo,
        setClientIframes,
        addConsoleMessage,
        clearConsole,
        setConsoleInput,
        addToConsoleHistory,
        setHistoryIndex,
        setSelectedTriggerId,
        setDisplayedNodeCount,
        clearServerNodeLog,
        handleConsoleSubmit,
        handleArrowUp,
        handleArrowDown,
        setClientDisplayOpen,
        addRuntimeError,
        clearRuntimeErrors,
        refreshClient,
        refreshAllClients,
    };
    
    return (
        <TesterContext.Provider value={value}>
            {children}
        </TesterContext.Provider>
    );
}

// Hook to use the tester context
export function useTester() {
    const context = useContext(TesterContext);
    if (context === undefined) {
        throw new Error('useTester must be used within a TesterProvider');
    }
    return context;
}

