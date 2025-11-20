"use client";

import { ChevronDown, ChevronUp, Dice5, Rocket, Save, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "~/app/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "~/app/components/ui/alert-dialog";
import type { Game } from "~/server/db/schema";
import { cn } from "~/lib/utils";
import { useEditor } from "./reducer/provider";

export function EditFooter(props: { game: Game }) {
    const router = useRouter();
    const game = props.game;
    const [open, setOpen] = useState(false);
    const { state, editor } = useEditor();

    const handleSave = async () => {
        try {
            await editor.saveChanges();
        } catch (error) {
            console.error('Failed to save:', error);
        }
    };

    const handleReset = () => {
        editor.clearChanges();
    };

    return <>
        <div className="h-12" />
        <footer className="transition-all duration-200 fixed bottom-0 w-full bg-m-accent-ultrashallow dark:bg-m-black dark:text-m-white flex flex-col text-sm">
            <div className="cursor-pointer flex flex-row justify-between items-center h-12" onClick={() => setOpen(!open)}>
                <div className="gap-6 ml-4 mr-auto flex flex-row">
                    <Button variant="ghost" onClick={e => {
                        e.preventDefault();
                        router.push("/game/" + game.id);
                    }}>
                        <Dice5 /><span className="text-xl font-bold">{game.name}</span>
                    </Button>
                </div>
                <div className="flex flex-row gap-2 ml-auto mr-4 items-center">
                    {/* Save Button */}
                    <Button 
                        id="save-button"
                        variant="ghost" 
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            void handleSave();
                        }}
                        disabled={!editor.hasUnsavedChanges() || state.saving}
                        className="h-8 w-8 p-0"
                        title="Save changes"
                    >
                        <Save className="h-4 w-4" />
                    </Button>

                    {/* Reset Button */}
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={(e) => e.stopPropagation()}
                                disabled={!editor.hasUnsavedChanges()}
                                className="h-8 w-8 p-0"
                                title="Reset changes"
                            >
                                <RotateCcw className="h-4 w-4" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Reset Changes</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Are you sure you want to reset all unsaved changes? This action cannot be undone.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={(e) => {
                                    e.stopPropagation();
                                    handleReset();
                                }}>Reset Changes</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>

                    {/* Deploy Button */}
                    <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            router.push("/deploy/" + game.id);
                        }}
                        className="h-8 w-8 p-0"
                        title="Deploy game"
                    >
                        <Rocket className="h-4 w-4" />
                    </Button>

                    {open ? <ChevronUp className="size-6" /> : <ChevronDown className="size-6" />}
                </div>
            </div>
            <div className={cn("bg-m-accent-ultrashallow dark:bg-m-black transition-all duration-300 border-t-2 border-m-black/15 dark:border-m-white/35", open ? "h-[calc(75vh-80px)] opacity-100" : "h-0 opacity-0")}>
                <div className="flex flex-col gap-4 justify-between p-4 h-full">
                    <div className="flex flex-row gap-4">
                        <h1>hello</h1>
                    </div>
                </div>
            </div>
        </footer>
    </>;
}