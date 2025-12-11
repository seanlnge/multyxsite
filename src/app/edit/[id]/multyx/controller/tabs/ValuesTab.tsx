"use client";

import { ScrollArea } from "~/app/components/ui/scroll-area";

type Props = {
    activeSubcategoryId?: string;
};

const descriptions: Record<string, string> = {
    booleans: "True/false flags to branch your workflow.",
    numbers: "Numeric values for counters, timers, and scoring.",
    strings: "Text values for labels, messages, and metadata.",
    lists: "Collections you can iterate or search through.",
};

export default function ValuesTab({ activeSubcategoryId }: Props) {
    const sub = activeSubcategoryId ?? "booleans";
    const title = sub[0]?.toUpperCase() + sub.slice(1);

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Values</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                    {descriptions[sub] ?? "Manage value blocks for your game."}
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-3 text-sm text-slate-700 dark:text-slate-200">
                    <div className="font-semibold">{title}</div>
                    <p className="text-slate-600 dark:text-slate-400">
                        Blocks for {title.toLowerCase()} will appear here. Use them to store data, feed conditions, and
                        drive your workflows.
                    </p>
                    <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                        More value-specific blocks can be added later.
                    </div>
                </div>
            </ScrollArea>
        </div>
    );
}

