"use client";

import { useState } from "react";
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
import { useEditor } from "../../edit/[id]/multyx/reducer/provider";

interface StateNameEditorProps {
    nodeId: string;
    currentStateName: string;
    children: React.ReactNode;
}

export default function StateNameEditor({ nodeId, currentStateName, children }: StateNameEditorProps) {
    const { editor } = useEditor();
    const [isOpen, setIsOpen] = useState(false);
    const [newName, setNewName] = useState(currentStateName);

    const handleOpen = () => {
        setNewName(currentStateName);
        setIsOpen(true);
    };

    const handleCancel = () => {
        setIsOpen(false);
        setNewName(currentStateName);
    };

    const handleSave = () => {
        if (newName.trim() && newName.trim() !== currentStateName) {
            editor.renameInteractiveState(nodeId, currentStateName, newName.trim());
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
                    className="cursor-pointer hover:underline font-medium text-sm"
                    onClick={handleOpen}
                >
                    {children}
                </div>
            </AlertDialogTrigger>
            <AlertDialogContent className="dark:bg-m-black/70 dark:text-white">
                <AlertDialogHeader>
                    <AlertDialogTitle className="text-left">
                        Rename state &apos;{currentStateName}&apos;
                    </AlertDialogTitle>
                </AlertDialogHeader>
                <div className="py-4">
                    <Input
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        onKeyDown={handleKeyPress}
                        placeholder="Enter new state name"
                        className="dark:bg-m-primary-blueshift dark:text-m-white"
                        autoFocus
                    />
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={handleCancel} className="dark:bg-m-black">
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction 
                        onClick={handleSave} 
                        disabled={!newName.trim() || newName.trim() === currentStateName} 
                        className="bg-m-accent text-m-black"
                    >
                        Rename
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
