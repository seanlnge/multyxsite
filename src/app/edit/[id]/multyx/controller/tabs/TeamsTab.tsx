"use client";

import { ScrollArea } from "~/app/components/ui/scroll-area";
import type { WorkspaceNode } from "../../reducer/types";

type TeamNode = WorkspaceNode<"team">;

type Props = {
    teams: TeamNode[];
    activeSubcategoryId?: string;
};

export default function TeamsTab({ teams, activeSubcategoryId }: Props) {
    const selectedTeam = teams.find((t) => t.nodeId === activeSubcategoryId);

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Teams</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                    Select a team subcategory to see details.
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-3">
                    {teams.length === 0 ? (
                        <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                            No teams yet. Add a Team basis node to populate this list.
                        </div>
                    ) : selectedTeam ? (
                        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 shadow-sm">
                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {selectedTeam.nodeName}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">Node ID: {selectedTeam.nodeId}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                Schema: {(selectedTeam.node as any).schema ?? "None"}
                            </div>
                        </div>
                    ) : (
                        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 shadow-sm text-xs text-slate-500">
                            Choose a team subcategory on the left.
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}

