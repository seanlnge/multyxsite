"use client";

import { useMemo } from "react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { useEditor } from "../../reducer/provider";

export default function MethodsTab() {
    const { state } = useEditor();
    const functions = useMemo(
        () => Object.values(state.nodes).filter((n) => n.nodeType === "function"),
        [state.nodes]
    );

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Methods</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                    Existing functions you can call from workflows.
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-2">
                    {functions.length === 0 ? (
                        <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                            No methods yet. Create a Function basis node to see it here.
                        </div>
                    ) : (
                        functions.map((fn) => (
                            <div
                                key={fn.nodeId}
                                className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 shadow-sm"
                            >
                                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    {fn.nodeName}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                    Node ID: {fn.nodeId}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}

