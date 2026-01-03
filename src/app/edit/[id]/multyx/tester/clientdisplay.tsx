"use client";

import { useTester } from "./provider";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Button } from "~/app/components/ui/button";
import { RefreshCcw, Terminal, X, Maximize2 } from "lucide-react";
import { cn } from "~/lib/utils";

export default function ClientDisplayContent() {
    const tester = useTester();

    const addClient = () => {
        const newId = crypto.randomUUID();
        tester.setClientIframes((prev) => [...prev, newId]);
        
        // Auto-inject compiled code into the new iframe after a short delay for mount
        setTimeout(() => {
            if (tester.compiledFrontendCode) {
                tester.refreshClient(newId, tester.compiledFrontendCode);
            }
        }, 100);
    };

    return (
        <div className="h-full w-full bg-slate-950 flex flex-col">
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-900/50">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Client Previews</h3>
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={addClient}
                    className="h-7 text-xs bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200"
                >
                    Add Client
                </Button>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-6 flex flex-wrap gap-6 justify-center">
                    {tester.clientIframes.map((clientId) => (
                        <ClientPreview key={clientId} clientId={clientId} />
                    ))}
                    {tester.clientIframes.length === 0 && (
                        <div className="mt-20 text-slate-500 italic">
                            No active clients. Click "Add Client" to start.
                        </div>
                    )}
                </div>
                <ScrollBar orientation="horizontal" />
                <ScrollBar orientation="vertical" />
            </ScrollArea>
        </div>
    );
}

function ClientPreview({ clientId }: { clientId: string }) {
    const tester = useTester();
    const isConsoleOpen = tester.clientConsoleOpen.get(clientId) ?? false;
    const messages = tester.clientConsoleMessages.get(clientId) ?? [];
    const consoleInput = tester.clientConsoleInputs.get(clientId) ?? "";

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            tester.handleClientConsoleSubmit(clientId, consoleInput);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            tester.handleClientArrowUp(clientId);
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            tester.handleClientArrowDown(clientId);
        }
    };

    const removeClient = () => {
        tester.setClientIframes((prev) => prev.filter((id) => id !== clientId));
    };

    return (
        <div className="flex flex-col gap-2 w-[400px] shrink-0">
            <div className="flex items-center justify-between bg-slate-800 px-3 py-1.5 rounded-t-lg border-b border-slate-700">
                <span className="text-xs font-mono text-slate-300 truncate max-w-[200px]">
                    Client: {clientId.split("-")[0]}...
                </span>
                <div className="flex items-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-slate-400 hover:text-white"
                        onClick={() => tester.toggleClientConsole(clientId)}
                        title="Toggle Console"
                    >
                        <Terminal className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-slate-400 hover:text-white"
                        onClick={() => {
                            if (tester.compiledFrontendCode) {
                                tester.refreshClient(clientId, tester.compiledFrontendCode);
                            }
                        }}
                        title="Refresh Client"
                    >
                        <RefreshCcw className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-slate-400 hover:text-red-400"
                        onClick={removeClient}
                        title="Remove Client"
                    >
                        <X className="h-3.5 w-3.5" />
                    </Button>
                </div>
            </div>
            
            <div className="relative aspect-video bg-white rounded-b-lg overflow-hidden border border-slate-700">
                <iframe
                    ref={(el) => {
                        if (el) tester.clientIframeRefs.current.set(clientId, el);
                        else tester.clientIframeRefs.current.delete(clientId);
                    }}
                    className="w-full h-full border-none"
                    title={`Client Preview ${clientId}`}
                />
                
                {isConsoleOpen && (
                    <div className="absolute inset-0 bg-slate-900/95 flex flex-col font-mono text-[10px]">
                        <div className="flex items-center justify-between px-2 py-1 bg-slate-800 border-b border-slate-700">
                            <span className="text-slate-400 uppercase tracking-wider">Console</span>
                            <button 
                                onClick={() => tester.toggleClientConsole(clientId)}
                                className="text-slate-500 hover:text-white"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </div>
                        <ScrollArea 
                            className="flex-1 p-2"
                            ref={(el) => {
                                if (el) tester.clientConsoleScrollAreaRefs.current.set(clientId, el);
                                else tester.clientConsoleScrollAreaRefs.current.delete(clientId);
                            }}
                        >
                            {messages.length === 0 ? (
                                <div className="text-slate-600 italic">No output...</div>
                            ) : (
                                messages.map((msg, i) => (
                                    <div key={i} className="mb-0.5 text-green-400 break-all">
                                        {msg}
                                    </div>
                                ))
                            )}
                            <ScrollBar orientation="vertical" />
                        </ScrollArea>
                        <div className="p-1.5 border-t border-slate-700 bg-slate-800">
                            <input
                                type="text"
                                value={consoleInput}
                                onChange={(e) => tester.setClientConsoleInput(clientId, e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="w-full bg-slate-900 text-green-400 border-none outline-none px-1.5 py-0.5 rounded"
                                placeholder="Enter command..."
                                autoComplete="off"
                                spellCheck={false}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}