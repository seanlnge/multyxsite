"use client";

import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useState } from "react";
import { Input } from "~/app/components/ui/input";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import { useEffect } from "react";

export default function SignalModal({ node }: { node: WorkspaceNode<"signal"> }) {
    const { editor } = useEditor();
    
    // Local state for editing typeString
    const [typeString, setTypeString] = useState("");
    
    // Initialize typeString
    useEffect(() => void setTypeString(node.node.typeString), [node.node.typeString, setTypeString]);

    // Update typeString in editor and local state
    const updateTypeString = (newTypeString: string) => {
        setTypeString(newTypeString);
        editor.updateNode<"signal">(node.nodeId, {
            node: {
                typeString: newTypeString
            }
        });
    };

    return (
        <div className="flex flex-col gap-3 p-3 w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <div className="flex flex-col gap-1">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Editing Signal Node</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Define the signal payload type</div>
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Type</label>
                <Input
                    value={typeString}
                    onChange={(e) => updateTypeString(e.target.value)}
                    placeholder="string | number"
                    className="h-8 font-mono"
                />
            </div>
        </div>
    );
}
