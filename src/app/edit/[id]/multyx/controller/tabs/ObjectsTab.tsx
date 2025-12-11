"use client";

import { ScrollArea } from "~/app/components/ui/scroll-area";
import type { WorkspaceNode } from "../../reducer/types";

type ObjectNode = WorkspaceNode<"object">;

type Props = {
    objects: ObjectNode[];
    activeSubcategoryId?: string;
};

export default function ObjectsTab({ objects, activeSubcategoryId }: Props) {
    const selected = objects.find((o) => o.nodeId === activeSubcategoryId);

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Objects</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                    Structured objects with lifecycle and methods.
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-3">
                    {objects.length === 0 ? (
                        <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                            No objects yet. Add an Object basis node to populate this list.
                        </div>
                    ) : selected ? (
                        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-3 shadow-sm space-y-2">
                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {selected.nodeName}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">Node ID: {selected.nodeId}</div>
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                                Fields: {(selected.node as any).fields?.length ?? 0}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                                Methods: {Object.keys((selected.node as any).methods ?? {}).length}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                                Display: {(selected.node as any).display?.type ?? "shape"}
                            </div>
                        </div>
                    ) : (
                        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 shadow-sm text-xs text-slate-500">
                            Choose an object subcategory on the left.
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}

