"use client";

import { useState } from "react";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "~/app/components/ui/alert-dialog";
import type { EditorStateAPI } from "../reducer/types";
import { useEditor } from "../reducer/provider";

interface NodeNameEditorProps {
    nodeId: string;
    nodeName: string;
    children: React.ReactNode;
}

export default function NodeNameEditor({ nodeId, nodeName, children }: NodeNameEditorProps) {
    const { editor } = useEditor();
    const [isOpen, setIsOpen] = useState(false);
    const [newName, setNewName] = useState(nodeName);

    const handleOpen = () => {
        setNewName(nodeName);
        setIsOpen(true);
    };

    const handleCancel = () => {
        setIsOpen(false);
        setNewName(nodeName);
    };

    const handleSave = () => {
        if (newName.trim()) {
            editor.updateNodeName(nodeId, newName.trim());
            setIsOpen(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            handleSave();
        } else if (e.key === "Escape") {
            handleCancel();
        }
    };

    return (
        <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
            <AlertDialogTrigger asChild>
                <div 
                    className="cursor-pointer hover:underline"
                    onClick={handleOpen}
                >
                    {children}
                </div>
            </AlertDialogTrigger>
            <AlertDialogContent className="dark:bg-m-primary-blueshift dark:text-violet-200 dark:border-m-primary-shallowultralight">
                <AlertDialogHeader>
                    <AlertDialogTitle className="text-left">
                        Changing the name for '{nodeName}'
                    </AlertDialogTitle>
                </AlertDialogHeader>
                <div className="py-4">
                    <Input
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        onKeyDown={handleKeyPress}
                        placeholder="Enter new name"
                        className="dark:bg-m-primary-shallowdark dark:text-m-white dark:border-m-primary-shallowultralight"
                        autoFocus
                    />
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel 
                        onClick={handleCancel}
                        className="dark:bg-m-primary-shallowdark dark:text-m-white dark:hover:bg-m-black"
                    >
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction 
                        onClick={handleSave}
                        className="dark:bg-m-primary-shallowdark dark:text-m-white dark:hover:bg-m-black"
                        disabled={!newName.trim()}
                    >
                        Save
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
} 