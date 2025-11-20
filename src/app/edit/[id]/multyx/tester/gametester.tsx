"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import type { KeyboardEvent } from "react";
import { Button } from "~/app/components/ui/button";
import { Play, StopCircle, Pause, StepForward, ChevronDown, ChevronUp, AlertTriangle, ArrowRight, Video } from "lucide-react";
import { useEditor } from "../reducer/provider";
import { useTester, type ServerNodeLogEntry } from "./provider";
import compile from "./compiler/index";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Separator } from "~/app/components/ui/separator";
import { Badge } from "~/app/components/ui/badge";
import { getNodeInfo } from "../nodes/nodeInfo";
import type { WorkspaceNode } from "../reducer/types";
import { isDisplayNodeType, isWorkflowInitiatorNodeType } from "../utils";

export default function GameTester() {
    const { state, editor } = useEditor();
    const tester = useTester();
    const isRunning = state.testerRunning;
    const [activeTab, setActiveTab] = useState<"server-console" | "workflow-log">("server-console");
    const [errorsExpanded, setErrorsExpanded] = useState(false);
    const [expandedNodeId, setExpandedNodeId] = useState<string | null>(null);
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
    
    // Check if tester should be visible
    const isVisible = state.activeComponentId === "tester";

    // Track previous running state to detect transitions
    const prevRunningRef = useRef(isRunning);
    const hasStartedRef = useRef(false);
    
    // Watch testerRunning state and start/stop game accordingly
    useEffect(() => {
        const wasRunning = prevRunningRef.current;
        const isNowRunning = isRunning;
        
        // Start the game when:
        // 1. testerRunning transitions from false to true and tester is visible, OR
        // 2. tester becomes visible while already running (and hasn't started yet)
        if (isNowRunning && !hasStartedRef.current) {
            void runGame();
            hasStartedRef.current = true;
        }
        
        // Stop the game when testerRunning transitions from true to false
        if (wasRunning && !isNowRunning) {
            stopGame();
            hasStartedRef.current = false;
        }
        
        prevRunningRef.current = isNowRunning;
    }, [isRunning, isVisible]); // eslint-disable-line react-hooks/exhaustive-deps
    // Note: runGame and stopGame are stable callbacks, but we intentionally don't include them
    // to avoid re-running when they change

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
            // Clear console and workflow logs when starting
            tester.clearConsole();
            tester.clearServerNodeLog();
            tester.setSelectedTriggerId(null);
            tester.clearRuntimeErrors();
            
            // First, stop any existing game to clean up
            tester.setClientIframes([]);
            if (tester.serverIframeRef.current) {
                const serverDoc = tester.serverIframeRef.current.contentDocument;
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
            if (tester.serverIframeRef.current) {
                const serverDoc = tester.serverIframeRef.current.contentDocument;
                
                if (serverDoc) {
                    serverDoc.open();
                    serverDoc.write(backendCode);
                    serverDoc.close();
                }
            }

            // Set isRunning and create client iframes
            editor.setTesterRunning(true);
            
            // Create the first client iframe
            const firstClientId = crypto.randomUUID();
            tester.setClientIframes([firstClientId]);

            // Wait for client iframe to be created in the DOM
            setTimeout(() => {
                // Load client iframe with fresh compiled code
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
            
            // Error handling - silently fail
            editor.setTesterRunning(false);
        }
    }, [ensureCodesLoaded, state.nodes, state.codes, state.gameId, editor, tester]);

    // Function to stop the game
    const stopGame = useCallback(() => {
        // Dispose of all client iframes - clear their content and remove from refs
        tester.clientIframeRefs.current?.forEach((iframe) => {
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
        tester.clientIframeRefs.current?.clear();
        
        // Clear client iframes from state (this will remove them from DOM)
        tester.setClientIframes([]);
        
        // Dispose of server iframe - clear its content
        if (tester.serverIframeRef.current) {
            try {
                // Set src to about:blank to fully stop execution
                tester.serverIframeRef.current.src = "about:blank";
            } catch {
                // Fallback: try to clear content directly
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

        // Clear client window mapping
        tester.clientWindowMap.current?.clear();

        // Don't clear console messages or workflow log on stop

        tester.setIsPaused(false);
        tester.setPausedNodeInfo(null);
        editor.setTesterRunning(false);
    }, [editor, tester]);

    useEffect(() => {
        if(tester.runtimeErrors.length > 0) {
            void stopGame();
        }
    }, [tester.runtimeErrors, stopGame]);

    // Reset expanded node when selected trigger changes
    useEffect(() => {
        setExpandedNodeId(null);
    }, [tester.selectedTriggerId]);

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
        tester.serverNodeLog.forEach((executions, triggerId) => {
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
    }, [tester.serverNodeLog]);

    // Get nodes filtered by selected initiator - show all executions flattened, in order
    const filteredNodes = useMemo(() => {
        if (tester.selectedTriggerId === null) {
            return [];
        }
        const executions = tester.serverNodeLog.get(tester.selectedTriggerId) ?? [];
        // Flatten all executions in order (newest execution first, but nodes within each execution in order)
        const allNodes: Array<{ id: string, depth: number, triggerId: string, parentId: string, run: number }> = [];
        // Reverse executions so newest is first, but keep nodes within each execution in order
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

    // Function to build node stack (up to 8 levels deep)
    const buildNodeStack = useCallback((nodeId: string, parentId: string, run: number, triggerId: string): Array<{ id: string; isMultyx: boolean }> => {
        const stack: Array<{ id: string; isMultyx: boolean }> = [];
        const executions = tester.serverNodeLog.get(triggerId) ?? [];
        
        // Find the execution that contains this node (search by nodeId, not run number)
        // This is necessary because non-initiator nodes are added to the newest execution
        // regardless of their run number
        let execution: Array<ServerNodeLogEntry> | undefined;
        for (const exec of executions) {
            if (exec.some(entry => entry.id === nodeId)) {
                execution = exec;
                break;
            }
        }
        
        // If not found by nodeId, fall back to matching by run number (for backwards compatibility)
        execution ??= executions.find(exec => exec.length > 0 && exec[0]!.run === run);
        
        if (!execution) return [{ id: nodeId, isMultyx: false }];
        
        // Create a map of nodeId to log entry for quick lookup
        const nodeMap = new Map<string, { id: string; parentId: string }>();
        execution.forEach(entry => {
            nodeMap.set(entry.id, entry);
        });
        
        // Start from the current node and traverse up
        let currentParentId: string | null = parentId;
        let depth = 0;
        const maxDepth = 8;
        
        // First, build the stack from root to current (reverse order)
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
                // Parent not found in this execution, might be from a different execution
                // Just add it as a regular node
                reverseStack.push({ id: currentParentId, isMultyx: false });
                break;
            }
            depth++;
        }
        
        // Reverse to get root -> current order
        stack.push(...reverseStack.reverse());
        // Add current node
        stack.push({ id: nodeId, isMultyx: false });
        
        return stack;
    }, [tester.serverNodeLog]);

    // Function to handle node click - toggle expansion
    const handleNodeClick = useCallback((nodeId: string) => {
        setExpandedNodeId(prev => prev === nodeId ? null : nodeId);
    }, []);

    // Function to open node in editor
    const handleOpenNode = useCallback((nodeId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const node = state.nodes[nodeId];
        if (!node) return;
        
        // For display nodes, open the display tab
        if (isDisplayNodeType(node.nodeType)) {
            editor.setActiveTab(node.nodeId);
        } else if (isWorkflowInitiatorNodeType(node.nodeType)) {
            // For trigger or receiver nodes, open the workflow tab
            editor.setActiveTab(node.nodeId);
        } else {
            // For other nodes, open the node in the editor
            editor.openNode(node.nodeId);
        }
    }, [state.nodes, editor]);

    return (
        <div className={`h-full flex flex-col bg-m-white dark:bg-slate-900 ${!isVisible ? "hidden" : ""}`}>
            {/* Header with pause/continue controls */}
            <div className="flex items-center justify-between p-4 border-b border-m-primary/50">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Game Tester
                </h2>
                <div className="flex items-center gap-2">
                    {isRunning ? (
                        <>
                            {!tester.isPaused ? (
                                <Button
                                    onClick={pauseWorkflows}
                                    className="bg-yellow-500 hover:bg-yellow-600 text-white"
                                    size="icon"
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
                            <Separator orientation="vertical" className="h-4 mx-2 rounded-full bg-slate-500" />
                            <Button
                                onClick={stopGame}
                                className="bg-red-500 hover:bg-red-600 text-white"
                                size="icon"
                            >
                                <StopCircle className="w-4 h-4" />
                            </Button>
                        </>
                    ) : (
                        <Button
                            id="run-game-button"
                            onClick={runGame}
                            className="bg-green-500 hover:bg-green-600 text-white"
                            size="icon"
                        >
                            <Play className="w-4 h-4" />
                        </Button>
                    )}
                </div>
            </div>

            {/* Hidden server iframe - always rendered so it's available */}
            <iframe
                ref={tester.serverIframeRef}
                className="hidden"
                title="Game Server"
            />

            {/* Content area */}
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {tester.consoleMessages.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                        <div className="text-center text-slate-600 dark:text-slate-400">
                            <p className="text-lg mb-2">Click the play button to start testing your game</p>
                            <p className="text-sm">This will compile your game and run it in an isolated environment</p>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Runtime Error Display */}
                        {tester.runtimeErrors.length > 0 && (
                            <div className={`border-b border-red-500/50 bg-red-900/20 flex-shrink-0 ${errorsExpanded ? "bg-red-900/50" : ""}`}>
                                <div
                                    className={`flex items-center justify-between px-4 py-2 cursor-pointer transition-colors ${errorsExpanded ? "hover:bg-transparent" : "hover:bg-red-900/30"}`}
                                    onClick={() => setErrorsExpanded(!errorsExpanded)}
                                >
                                    <div className="flex items-center gap-2">
                                        <AlertTriangle className="w-5 h-5 text-red-500" />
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
                                                        <AlertTriangle className="w-4 h-4 text-red-500 mt-1 flex-shrink-0" />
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
                                                                <pre className="text-xs text-red-300/70 font-mono bg-black/30 p-2 rounded overflow-x-auto whitespace-pre-wrap break-words">
                                                                    {error.stack}
                                                                </pre>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                            <ScrollBar orientation="vertical" width="w-1" />
                                        </ScrollArea>
                                    </div>
                                )}
                            </div>
                        )}
                        
                        {/* Custom Tab Header */}
                        <div className="w-full flex bg-slate-300 dark:bg-m-primary-dark/70 flex-shrink-0">
                            <button
                                onClick={() => setActiveTab("server-console")}
                                className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                                    activeTab === "server-console"
                                        ? "bg-m-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                                }`}
                            >
                                Server Console
                            </button>
                            <button
                                id="workflow-log-button"
                                onClick={() => setActiveTab("workflow-log")}
                                className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                                    activeTab === "workflow-log"
                                        ? "bg-m-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                                }`}
                            >
                                Workflow Log
                            </button>
                        </div>

                        {/* Tab Content */}
                        <div className="flex-1 min-h-0 overflow-hidden">
                            {activeTab === "server-console" ? (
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
                                        <ScrollBar orientation="vertical" width="w-1" />
                                    </ScrollArea>
                                    <div className="border-t-2 border-slate-700 bg-slate-900 flex-shrink-0">
                                        <input
                                            type="text"
                                            value={tester.consoleInput}
                                            onChange={(event) => tester.setConsoleInput(event.target.value)}
                                            onKeyDown={handleServerConsoleKeyDown}
                                            spellCheck={false}
                                            autoComplete="off"
                                            className="w-full bg-slate-800 text-green-400 placeholder:text-slate-500 font-mono text-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-m-primary"
                                            placeholder="Enter server command..."
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div id="workflow-log-panel" className="border-2 border-blue-500/30 overflow-hidden shadow-lg bg-slate-900 text-green-400 font-mono text-sm h-full flex flex-col">
                                            {tester.selectedTriggerId === null ? (
                                                /* Initiators List */
                                                <ScrollArea className="flex-1 p-4">
                                                    {uniqueInitiators.length === 0 ? (
                                                        <div className="text-slate-500 italic">No workflow initiators executed yet...</div>
                                                    ) : (
                                                        <div className="flex flex-col gap-2" id="workflow-log-initiators-list">
                                                            {uniqueInitiators.map(({ initiatorId, run, executionCount }: { initiatorId: string; run: number; executionCount: number }) => {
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
                                                    <ScrollBar orientation="vertical" width="w-1" />
                                                </ScrollArea>
                                            ) : (
                                                /* Workflow Nodes for Selected Initiator */
                                                <div id="workflow-log-nodes-list" className="flex flex-col h-full">
                                                    <div className="border-b border-slate-700 p-2 flex items-center gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => tester.setSelectedTriggerId(null)}
                                                            className="flex-shrink-0 text-xs h-7"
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
                                                                    {filteredNodes.slice(0, tester.displayedNodeCount).map(({ id, depth, parentId, run }: { id: string; depth: number; parentId: string; run: number }, index: number, array: typeof filteredNodes) => {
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
                                                                                            {/* Node Stack */}
                                                                                            <div>
                                                                                                <div className="text-xs font-semibold text-slate-400 mb-2">Node Stack</div>
                                                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                                                    {nodeStack.map((stackItem, stackIndex) => {
                                                                                                        if (stackItem.isMultyx) {
                                                                                                            return (
                                                                                                                <div key={stackIndex} className="flex items-center gap-2">
                                                                                                                    <div className="bg-purple-500/50 border-2 border-purple-500 rounded-lg px-2 py-1 flex items-center gap-1.5">
                                                                                                                        <Video className="w-3 h-3 text-purple-200" />
                                                                                                                        <span className="text-xs font-header text-white">Multyx</span>
                                                                                                                    </div>
                                                                                                                    {stackIndex < nodeStack.length - 1 && (
                                                                                                                        <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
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
                                                                                                                        <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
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
                                                                                                                    <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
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
                                                        <ScrollBar orientation="vertical" width="w-1" />
                                                    </ScrollArea>
                                                </div>
                                            )}
                                        </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

