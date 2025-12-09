"use client";

import type { WorkspaceNode } from "../../reducer/types";

export default function ScriptModal({}: { node: WorkspaceNode<"script"> }) {
    return (
        <div className="flex flex-col gap-3 p-3 w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Editing Script Node</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
                Script nodes run inline code. Use the code view to edit logic; context blocks remain available automatically.
            </div>
        </div>
    );
}