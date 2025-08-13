"use client";

import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import { WorkspaceNode } from "../reducer/types";
import { useEffect } from "react";
import NodeNameEditor from "../components/nodenameeditor";
import {
    AlertDialog,
    AlertDialogAction,  
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "~/app/components/ui/alert-dialog";
import { useEditor } from "../reducer/provider";

export default function MultyxModal() {
    const { state, editor } = useEditor();
    
    return (
        <div>
            <div className="flex flex-row gap-2 p-4 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <span className="text-2xl font-semibold">
                        Multyx
                    </span>
                    <span className="text-gray-500 font-medium capitalize">Multyx</span>
                </h1>
            </div>
            
            <div className="flex flex-col gap-2 p-4">
                <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold text-lg">Parameters</div>
                </div>
            </div>
        </div>
    );
}