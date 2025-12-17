"use client";

import { useMemo } from "react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { useEditor } from "../../reducer/provider";
import type { WorkspaceNode } from "../../reducer/types";

export default function MethodsTab() {
    const { state } = useEditor();

    const objects = useMemo(
        () => Object.values(state.nodes).filter((n): n is WorkspaceNode<"object"> => n.nodeType === "object"),
        [state.nodes],
    );

    const methods = useMemo(() => {
        return objects.flatMap((obj) =>
            Object.keys(obj.node.methods ?? {}).map((methodName) => ({
                id: `${obj.id}:${methodName}`,
                objectId: obj.id,
                objectName: obj.node.name,
                methodName,
            })),
        );
    }, [objects]);

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Methods</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                    Object methods available in your workspace.
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-2">
                    {methods.length === 0 ? (
                        <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                            No object methods yet. Add methods on an Object basis node.
                        </div>
                    ) : (
                        methods.map((m) => (
                            <div
                                key={m.id}
                                className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 shadow-xs"
                            >
                                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    {m.objectName}.{m.methodName}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                    Object ID: {m.objectId}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}

