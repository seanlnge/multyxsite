"use client";

import { useMemo } from "react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { useEditor } from "../../reducer/provider";

export default function ClientTab() {
    const { state } = useEditor();
    const clients = useMemo(
        () => Object.values(state.nodes).filter((n) => n.nodeType === "client"),
        [state.nodes]
    );

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Client</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                    Configure client-related logic and signals.
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-2">
                    {clients.length === 0 ? (
                        <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                            No client nodes yet. Add a Client basis node to manage controllers and schema.
                        </div>
                    ) : (
                        clients.map((client) => (
                            <div
                                key={client.nodeId}
                                className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 shadow-sm"
                            >
                                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    {client.nodeName}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                    Controllers: {(client.node as any).controller?.length ?? 0}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}

