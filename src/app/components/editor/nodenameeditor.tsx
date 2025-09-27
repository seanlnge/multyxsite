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
                    className="cursor-pointer hover:underline font-header truncate"
                    onClick={handleOpen}
                >
                    {children}
                </div>
            </AlertDialogTrigger>
            <AlertDialogContent className="dark:bg-m-black/70 dark:text-white">
                <AlertDialogHeader>
                    <AlertDialogTitle className="text-left">
                        Changing the name for &apos;{nodeName}&apos;
                    </AlertDialogTitle>
                </AlertDialogHeader>
                <div className="py-4">
                    <Input
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        onKeyDown={handleKeyPress}
                        placeholder="Enter new name"
                        className="dark:bg-m-primary-blueshift dark:text-m-white"
                        autoFocus
                    />
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={handleCancel} className="dark:bg-m-black">
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction onClick={handleSave} disabled={!newName.trim()} className="bg-m-accent text-m-black">
                        Save
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
} 