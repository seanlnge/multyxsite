"use client";

import { useCallback, useState, useEffect, useRef } from "react";
import { Button } from "~/app/components/ui/button";
import { Code, Square, Columns2, Columns3, MoreHorizontal, Plus, Trash2, RefreshCcw } from "lucide-react";
import { useTester } from "./provider";
import { useEditor } from "../reducer/provider";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "~/app/components/ui/dropdown-menu";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import compile from "./compiler/index";

export default function ClientDisplay() {
    const tester = useTester();
    const { state } = useEditor();
    const containerRef = useRef<HTMLDivElement>(null);
    const [scaleRatio, setScaleRatio] = useState(0.4);
    const [gridCols, setGridCols] = useState(1);

    // Helper function to get compiled frontend code
    const getCompiledFrontendCode = useCallback(() => {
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
        return frontendCode;
    }, [state.nodes, state.codes, state.gameId]);

    // Function to add another client
    const addClient = useCallback(() => {
        const newClientId = crypto.randomUUID();
        tester.setClientIframes(prev => [...prev, newClientId]);

        const frontendCode = getCompiledFrontendCode();

        // Wait a bit for the iframe to be created
        setTimeout(() => {
            const iframe = tester.clientIframeRefs.current?.get(newClientId);
            if (iframe) {
                const clientDoc = iframe.contentDocument;
                if (clientDoc) {
                    clientDoc.open();
                    clientDoc.write(frontendCode);
                    clientDoc.close();
                }
            }
        }, 100);
    }, [tester, getCompiledFrontendCode]);

    const removeClient = useCallback((clientId: string) => {
        tester.setClientIframes(prev => prev.filter(id => id !== clientId));
    }, [tester]);

    const removeAllClients = useCallback(() => {
        tester.setClientIframes([]);
    }, [tester]);

    // Refresh a single client
    const refreshClient = useCallback((clientId: string) => {
        const frontendCode = getCompiledFrontendCode();
        tester.refreshClient(clientId, frontendCode);
    }, [tester, getCompiledFrontendCode]);

    // Refresh all clients
    const refreshAllClients = useCallback(() => {
        const frontendCode = getCompiledFrontendCode();
        tester.refreshAllClients(frontendCode);
    }, [tester, getCompiledFrontendCode]);

    // Update scale ratio when container resizes or grid columns change
    useEffect(() => {
        if (!containerRef.current) return;

        const updateScale = () => {
            if (containerRef.current) {
                const padding = 32; // Padding from ScrollArea
                const gap = 16; // Gap between grid items
                const settingsPanelWidth = 52; // Settings panel width
                const containerWidth = containerRef.current.clientWidth - padding;
                
                // Calculate available width per column
                // Account for gaps between columns: (gridCols - 1) * gap
                const availableWidthPerColumn = (containerWidth - (gridCols - 1) * gap) / gridCols;
                const widthForIframe = availableWidthPerColumn - settingsPanelWidth;
                
                const newScale = Math.min(widthForIframe / 1280, 1); // Max scale of 1
                setScaleRatio(newScale);
            }
        };

        // Initial calculation
        updateScale();

        // Create ResizeObserver to watch for container size changes
        const resizeObserver = new ResizeObserver(() => {
            updateScale();
        });

        resizeObserver.observe(containerRef.current);

        return () => {
            resizeObserver.disconnect();
        };
    }, [gridCols]);

    function IFrameComponent({ clientId, index }: { clientId: string, index: number }) {
        return (<div 
            key={clientId} 
            className="bg-white dark:bg-slate-800 rounded-lg shadow-lg overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col"
        >
            <div className="flex flex-row">
                <div 
                    className="bg-slate-200 dark:bg-slate-900 overflow-hidden"
                    style={{
                        width: `${Math.round(1280 * scaleRatio)}px`,
                        height: `${Math.round(720 * scaleRatio)}px`
                    }}
                >
                    <iframe
                        ref={(el) => {
                            if (el) {
                                tester.clientIframeRefs.current?.set(clientId, el);
                            } else {
                                tester.clientIframeRefs.current?.delete(clientId);
                            }
                        }}
                        className="bg-white w-[1280px] h-[720px] origin-top-left"
                        style={{
                            transform: `scale(${scaleRatio})`
                        }}
                        title={`Game Client ${tester.clientIframes.indexOf(clientId) + 1}`}
                    />
                </div>
                    
                {/* Right side - Settings panel */}
                <div
                    className="flex-1 border-l-2 border-slate-200 dark:border-slate-700 flex flex-col items-center py-4"
                    style={{
                        backgroundColor: `hsla(${(clientId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 360) * 137 % 360}, 100%, 50%, 0.3)`
                    }}
                >
                    {/* Display number at top */}
                    <div className="text-center mb-auto text-white font-bold text-sm">
                        {index + 1}
                    </div>
                    
                    {/* Buttons at bottom */}
                    <div className="flex flex-col gap-2">
                        {/* Code/Console button */}
                        <Button
                            variant="ghost"
                            size="icon"
                            className={`w-10 h-10 ${tester.clientConsoleOpen.get(clientId) ? 'text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30' : 'text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400'}`}
                            title="Client Console"
                            onClick={() => tester.toggleClientConsole(clientId)}
                        >
                            <Code className="w-5 h-5" />
                        </Button>
                        
                        {/* More options button */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="w-10 h-10 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                                    title="Client Options"
                                >
                                    <MoreHorizontal className="w-5 h-5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                    className="cursor-pointer"
                                    onClick={() => refreshClient(clientId)}
                                >
                                    <RefreshCcw className="w-4 h-4 mr-2" />
                                    Refresh Client
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    className="text-red-600 dark:text-red-400 cursor-pointer"
                                    onClick={() => removeClient(clientId)}
                                >
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Delete Client
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </div>
            
            {/* Client Console */}
            {tester.clientConsoleOpen.get(clientId) && (
                <div className="border-t border-slate-200 dark:border-slate-700 flex flex-col bg-slate-900 text-green-400 font-mono text-sm" style={{ maxHeight: '300px' }}>
                    <ScrollArea 
                        ref={(el) => {
                            if (el) {
                                tester.clientConsoleScrollAreaRefs.current?.set(clientId, el);
                            } else {
                                tester.clientConsoleScrollAreaRefs.current?.delete(clientId);
                            }
                        }}
                        className="flex-1 min-h-0"
                    >
                        <div className="p-2">
                            {(tester.clientConsoleMessages.get(clientId) ?? []).length === 0 ? (
                                <div className="text-slate-500 italic">No console output yet...</div>
                            ) : (
                                (tester.clientConsoleMessages.get(clientId) ?? []).map((message, msgIndex) => (
                                    <div key={msgIndex} className="mb-1">
                                        {message}
                                    </div>
                                ))
                            )}
                        </div>
                        <ScrollBar orientation="vertical" width="w-1" />
                    </ScrollArea>
                    <div className="border-t-2 border-slate-700 bg-slate-800 flex-shrink-0">
                        <SingleLineCodeEditor
                            value={tester.clientConsoleInputs.get(clientId) ?? ""}
                            language="js"
                            onChange={(value) => tester.setClientConsoleInput(clientId, value)}
                            allowedNodeIds={[]}
                            nodesMap={{}}
                            className="bg-slate-800"
                            onEnter={() => tester.handleClientConsoleSubmit(clientId, tester.clientConsoleInputs.get(clientId) ?? "")}
                            onArrowUp={() => tester.handleClientArrowUp(clientId)}
                            onArrowDown={() => tester.handleClientArrowDown(clientId)}
                        />
                    </div>
                </div>
            )}
            
            {/* Client info footer */}
            <div className="px-4 py-2 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Client {index + 1}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">
                    {clientId.slice(0, 8)}
                </span>
            </div>
        </div>);
    }

    return (
        <div ref={containerRef} className={`h-[calc(100%-40px)] w-full bg-slate-100 dark:bg-slate-900 flex flex-col ${tester.clientDisplayOpen ? '' : 'hidden'}`}>
            {/* Control Panel */}
            <div className="flex items-center justify-between px-4 py-2 bg-slate-200 dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700">
                <div className="flex gap-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-3 hover:bg-m-primary-light"
                        onClick={refreshAllClients}
                        title="Refresh All Clients"
                    >
                        <RefreshCcw className="w-4 h-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-3 hover:bg-m-primary-light"
                        onClick={() => removeAllClients()}
                    >
                        <Trash2 className="w-4 h-4" />
                    </Button>
                </div>
                <div className="flex gap-2">
                    {[1, 2, 3].map((cols) => (
                        <Button
                            key={cols}
                            onClick={() => setGridCols(cols)}
                            variant="default"
                            size="sm"
                            className={`h-8 px-3 hover:bg-m-primary-light ${gridCols === cols ? 'bg-m-primary border-m-primary' : ''}`}
                        >
                            {cols == 1 && <Square className="w-4 h-4" />}
                            {cols == 2 && <Columns2 className="w-4 h-4" />}
                            {cols == 3 && <Columns3 className="w-4 h-4" />}
                        </Button>
                    ))}
                </div>
            </div>
            
            {tester.clientIframes.length === 0 ? (
                <div className="flex flex-col gap-4 items-center justify-center h-full">
                    <div className="text-center text-slate-600 dark:text-slate-400">
                        <p className="text-lg mb-2">No active clients</p>
                        <p className="text-sm">Restart the tester or click the button below</p>
                    </div>
                    {/* Add Another Client button - inline */}
                    <div className="flex-shrink-0 flex items-center w-1/2">
                        <Button
                            onClick={addClient}
                            variant="ghost"
                            className="h-10 w-full border border-m-primary/50 text-m-primary hover:text-m-black hover:dark:text-m-white hover:bg-m-primary/50"
                        >
                            Create Client <Plus className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            ) : (
                <ScrollArea className="w-full p-4 h-full flex-1">
                    <div className={`grid gap-4 ${gridCols === 1 ? 'grid-cols-1' : gridCols === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                        {Array(gridCols).fill(0).map((_, i) => i).map(column => (
                            <div key={column} className="flex flex-col gap-4">
                                {tester.clientIframes.filter((_, index) => index % gridCols === column).map((clientId, index) => (
                                    <div 
                                        key={clientId} 
                                        className="bg-white dark:bg-slate-800 rounded-lg shadow-lg overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col"
                                    >
                                        <div className="flex flex-row">
                                            <div 
                                                className="bg-slate-200 dark:bg-slate-900 overflow-hidden"
                                                style={{
                                                    width: `${Math.round(1280 * scaleRatio)}px`,
                                                    height: `${Math.round(720 * scaleRatio)}px`
                                                }}
                                            >
                                                <iframe
                                                    ref={(el) => {
                                                        if (el) {
                                                            tester.clientIframeRefs.current?.set(clientId, el);
                                                        } else {
                                                            tester.clientIframeRefs.current?.delete(clientId);
                                                        }
                                                    }}
                                                    className="bg-white w-[1280px] h-[720px] origin-top-left"
                                                    style={{
                                                        transform: `scale(${scaleRatio})`
                                                    }}
                                                    title={`Game Client ${tester.clientIframes.indexOf(clientId) + 1}`}
                                                />
                                            </div>
                                                
                                            {/* Right side - Settings panel */}
                                            <div
                                                className="flex-1 border-l-2 border-slate-200 dark:border-slate-700 flex flex-col items-center py-4"
                                                style={{
                                                    backgroundColor: `hsla(${(clientId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 360) * 137 % 360}, 100%, 50%, 0.3)`
                                                }}
                                            >
                                                {/* Display number at top */}
                                                <div className="text-center mb-auto text-white font-bold text-sm">
                                                    {index * gridCols + column + 1}
                                                </div>
                                                
                                                {/* Buttons at bottom */}
                                                <div className="flex flex-col gap-2">
                                                    {/* Code/Console button */}
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className={`w-10 h-10 ${tester.clientConsoleOpen.get(clientId) ? 'text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30' : 'text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400'}`}
                                                        title="Client Console"
                                                        onClick={() => tester.toggleClientConsole(clientId)}
                                                    >
                                                        <Code className="w-5 h-5" />
                                                    </Button>
                                                    
                                                    {/* More options button */}
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="w-10 h-10 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                                                                title="Client Options"
                                                            >
                                                                <MoreHorizontal className="w-5 h-5" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuItem
                                                                className="cursor-pointer"
                                                                onClick={() => refreshClient(clientId)}
                                                            >
                                                                <RefreshCcw className="w-4 h-4 mr-2" />
                                                                Refresh Client
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                className="text-red-600 dark:text-red-400 cursor-pointer"
                                                                onClick={() => removeClient(clientId)}
                                                            >
                                                                <Trash2 className="w-4 h-4 mr-2" />
                                                                Delete Client
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        {/* Client Console */}
                                        {tester.clientConsoleOpen.get(clientId) && (
                                            <div className="border-t border-slate-200 dark:border-slate-700 flex flex-col bg-slate-900 text-green-400 font-mono text-sm" style={{ maxHeight: '300px' }}>
                                                <ScrollArea 
                                                    ref={(el) => {
                                                        if (el) {
                                                            tester.clientConsoleScrollAreaRefs.current?.set(clientId, el);
                                                        } else {
                                                            tester.clientConsoleScrollAreaRefs.current?.delete(clientId);
                                                        }
                                                    }}
                                                    className="flex-1 min-h-0"
                                                >
                                                    <div className="p-2">
                                                        {(tester.clientConsoleMessages.get(clientId) ?? []).length === 0 ? (
                                                            <div className="text-slate-500 italic">No console output yet...</div>
                                                        ) : (
                                                            (tester.clientConsoleMessages.get(clientId) ?? []).map((message, msgIndex) => (
                                                                <div key={msgIndex} className="mb-1">
                                                                    {message}
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                    <ScrollBar orientation="vertical" width="w-1" />
                                                </ScrollArea>
                                                <div className="border-t-2 border-slate-700 bg-slate-800 flex-shrink-0">
                                                    <SingleLineCodeEditor
                                                        value={tester.clientConsoleInputs.get(clientId) ?? ""}
                                                        language="js"
                                                        onChange={(value) => tester.setClientConsoleInput(clientId, value)}
                                                        allowedNodeIds={[]}
                                                        nodesMap={{}}
                                                        className="bg-slate-800"
                                                        onEnter={() => tester.handleClientConsoleSubmit(clientId, tester.clientConsoleInputs.get(clientId) ?? "")}
                                                        onArrowUp={() => tester.handleClientArrowUp(clientId)}
                                                        onArrowDown={() => tester.handleClientArrowDown(clientId)}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                        
                                        {/* Client info footer */}
                                        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                Client {index * gridCols + column + 1}
                                            </span>
                                            <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">
                                                {clientId.slice(0, 8)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                    {/* Add Another Client button - inline */}
                    <div className="flex-shrink-0 flex items-center mt-4">
                        <Button
                            onClick={addClient}
                            variant="ghost"
                            className="h-10 w-full border border-m-primary/50 text-m-primary hover:text-m-black hover:dark:text-m-white hover:bg-m-primary/50"
                        >
                            Add New Client <Plus className="w-4 h-4" />
                        </Button>
                    </div>
                    <ScrollBar orientation="vertical" width="w-1" />
                </ScrollArea>
            )}
        </div>
    );
}

