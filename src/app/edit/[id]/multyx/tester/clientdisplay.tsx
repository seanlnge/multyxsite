"use client";

import { useTester } from "./provider";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Button } from "~/app/components/ui/button";
import { RefreshCcw, X, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

export default function ClientDisplayContent() {
    const tester = useTester();
    const [errorsExpanded, setErrorsExpanded] = useState(false);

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
            <ScrollArea className="flex-1">
                <div className="p-6 flex flex-wrap gap-6 justify-center">
                    {tester.clientIframes.map((clientId) => (
                        <ClientPreview key={clientId} clientId={clientId} />
                    ))}
                    {tester.clientIframes.length === 0 && (
                        <div className="mt-20 text-slate-500 italic">
                            No active clients. Click &quot;Add Client&quot; to start.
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
    const cameraPosition = tester.clientCameraPositions.get(clientId) ?? null;
    const previewWidth = 1280;
    const previewHeight = 720;
    const previewScale = 0.5;
    const scaledWidth = Math.round(previewWidth * previewScale);
    const scaledHeight = Math.round(previewHeight * previewScale);

    const removeClient = () => {
        tester.setClientIframes((prev) => prev.filter((id) => id !== clientId));
    };

    const reloadClient = () => {
        const newId = crypto.randomUUID();
        tester.setClientIframes((prev) => prev.map((id) => (id === clientId ? newId : id)));
        setTimeout(() => {
            if (tester.compiledFrontendCode) {
                tester.refreshClient(newId, tester.compiledFrontendCode);
            }
        }, 100);
    };

    return (
        <div className="flex flex-col gap-2 shrink-0" style={{ width: scaledWidth }}>
            <div className="flex items-center justify-between bg-slate-800 px-3 py-1.5 border-b border-slate-700">
                <span className="text-xs font-mono text-slate-300 truncate max-w-[260px]">
                    Camera: {cameraPosition ? `(x: ${cameraPosition.x.toFixed(2)}, y: ${cameraPosition.y.toFixed(2)})` : "--"}
                </span>
                <div className="flex items-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-slate-400 hover:text-white"
                        onClick={reloadClient}
                        title="Reload Client"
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
            
            <div
                className="relative bg-white overflow-hidden border border-slate-700"
                style={{ width: scaledWidth, height: scaledHeight }}
            >
                <iframe
                    ref={(el) => {
                        if (el) tester.clientIframeRefs.current.set(clientId, el);
                        else tester.clientIframeRefs.current.delete(clientId);
                    }}
                    name={clientId}
                    className="border-none origin-top-left"
                    style={{
                        width: previewWidth,
                        height: previewHeight,
                        transform: `scale(${previewScale})`
                    }}
                    title={`Client Preview ${clientId}`}
                />
            </div>
        </div>
    );
}