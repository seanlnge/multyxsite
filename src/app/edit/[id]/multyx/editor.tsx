"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import GraphView from "./graphview/graphview";
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from "~/app/components/ui/resizable";
import { Button } from "~/app/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "~/app/components/ui/dialog";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { useEditor } from "./reducer/provider";
import useWindowDimensions from "~/app/components/hooks/use-window";
import type { WorkspaceNodeType, BasisNodeType } from "./reducer/types";
import { Separator } from "~/app/components/ui/separator";
//import { useTutorialContext } from "./tutorial/provider";
import SelectorPanel from "./controller/controlpanel";
import { ValueDropProvider } from "./graphview/nodes/parameters/valuedrop";

export function MainEditor() {
    //const { startTutorial } = useTutorialContext();
    const { state, editor } = useEditor();
    const { toast } = useToast();

    useEffect(() => {
        if(!state.error) return;
        toast({
            title: "Uh oh!",
            description: state.error,
            variant: "destructive",
            duration: 3000
        });
        editor.clear();
    }, [state.error, toast, editor]);

    useEffect(() => {
        if(!state.success) return;
        toast({
            title: "Success!",
            description: state.success,
            className: "bg-green-300",
            duration: 3000
        });
        editor.clear();
    }, [state.success, toast, editor]);

    const handleSave = useCallback(() => {
        if(state.saving) return;
        void editor.saveChanges();
    }, [state.saving, editor]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            const ctrlKey = event.ctrlKey || event.metaKey;
            if (ctrlKey && event.key === 's') {
                event.preventDefault();
                handleSave();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [handleSave]);


    // Create node dialog state
    const [isCreateNodeDialogOpen, setIsCreateNodeDialogOpen] = useState(false);
    const [newNodeName, setNewNodeName] = useState("");
    const [newNodeType, setNewNodeType] = useState<WorkspaceNodeType>("team");
    
    useEffect(() => {
        if(isCreateNodeDialogOpen) {
            // Default to trigger for workflow tabs
            setNewNodeType("trigger");
        }
    }, [isCreateNodeDialogOpen]);
    
    const dimensions = useWindowDimensions();
    const width = dimensions?.width ?? 100;

    const [isTutorialStarted, setIsTutorialStarted] = useState(() => state.template !== "tutorial");
    const [isMounted, setIsMounted] = useState(false);
    const tutorialStorageKey = useMemo(() => `tutorial-completed-${state.gameId}`, [state.gameId]);
    
    useEffect(() => {
        setIsMounted(true);
    }, []);

    useEffect(() => {
        if(!isMounted) return;
        if(state.template !== "tutorial") {
            setIsTutorialStarted(true);
            return;
        }
        setIsTutorialStarted(Boolean(localStorage.getItem(tutorialStorageKey)));
    }, [isMounted, state.template, tutorialStorageKey]);

    // Don't render ResizablePanelGroup until after mount to prevent ID mismatches
    if (!isMounted) {
        return (
            <main className="flex-1 relative flex flex-row bg-m-white dark:bg-m-black dark:text-m-white max-h-[calc(100vh-96px)]">
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-muted-foreground">Loading...</div>
                </div>
            </main>
        );
    }

    return (
        <main className="flex-1 relative flex flex-row bg-m-white dark:bg-m-black dark:text-m-white max-h-[calc(100vh-96px)]">
            {state.template === "tutorial" && !isTutorialStarted && (
                <div className="absolute top-0 left-0 w-full h-full bg-m-primary-ultradark/70 backdrop-blur-xs z-50">
                    <div className="flex flex-col items-center justify-center h-full gap-8 text-center">
                        <h1 className="text-3xl text-white font-bold font-header">Welcome to the Multyx<span className="text-m-accent">Create</span> Editor</h1>
                        <p className="text-lg text-gray-300 w-[500px]">Let&apos;s make a simple multiplayer clicking game to show you the ropes.</p>
                        <div className="flex flex-row gap-4">
                            <Button onClick={() => {
                                setIsTutorialStarted(true);
                                //startTutorial();
                            }} className="bg-m-accent-light text-m-black font-semibold w-48 hover:bg-m-accent-ultralight duration-300 shadow-xs shadow-m-accent-dark">
                                Start Tutorial
                            </Button>
                            <Button onClick={() => {
                                setIsTutorialStarted(true);
                                localStorage.setItem(tutorialStorageKey, "true");
                            }} variant="ghost" className="text-gray-300 w-48 bg-white/10">
                                Skip Tutorial
                            </Button>
                        </div>
                    </div>
                </div>
            )}
            
            <ValueDropProvider>
                <ResizablePanelGroup direction="horizontal" className="w-full h-full bg-m-white/80 dark:bg-m-black/80">
                    <ResizablePanel id="graphview-panel" className="h-full flex flex-row">
                        <GraphView />
                    </ResizablePanel>

                    <ResizableHandle className="opacity-0" />

                    <ResizablePanel className="h-full flex flex-row" minSize={Math.round(48 / width * 100)} defaultSize={50}>
                        <SelectorPanel />
                    </ResizablePanel>
                </ResizablePanelGroup>
            </ValueDropProvider>
            
            {/* Create Node Dialog */}
            <Dialog open={isCreateNodeDialogOpen} onOpenChange={setIsCreateNodeDialogOpen}>
                <DialogContent className="sm:max-w-[425px] dark:bg-m-black dark:text-m-white">
                    <DialogHeader>
                        <DialogTitle>Create New Node</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <div className="text-sm font-medium">Node Name</div>
                            <Input
                                placeholder="Enter node name..."
                                value={newNodeName}
                                onChange={(e) => setNewNodeName(e.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <div className="text-sm font-medium">Node Type</div>
                            <Select value={newNodeType} onValueChange={(value) => setNewNodeType(value as typeof newNodeType)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="dark:bg-m-black dark:text-m-white">
                                    <SelectItem value="trigger">Trigger</SelectItem>
                                    <Separator />
                                    <SelectItem value="loop">Loop</SelectItem>
                                    <SelectItem value="if">If</SelectItem>
                                    <SelectItem value="script">Script</SelectItem>
                                    <SelectItem value="action">Action</SelectItem>
                                    <Separator />
                                    <SelectItem value="team">Team</SelectItem>
                                    <SelectItem value="object">Object</SelectItem>
                                    <SelectItem value="client">Client</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" className="dark:bg-m-black dark:text-m-white" onClick={() => setIsCreateNodeDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-m-accent dark:hover:bg-m-accent-dark text-m-black"
                            onClick={() => {
                                if (newNodeName.trim()) {
                                    // Check if it's a workflow initiator (trigger)
                                    if (newNodeType === "trigger") {
                                        editor.createWorkflowInitiator("trigger", newNodeName.trim());
                                    } else if (["team", "object", "client"].includes(newNodeType)) {
                                        editor.createBasisNode(newNodeType as BasisNodeType, newNodeName.trim());
                                    } else {
                                        // Workflow nodes - these should be created from the workflow graph
                                        // For now, just create as basis if somehow selected
                                        console.warn("Workflow nodes should be created from the graph");
                                    }
                                    setIsCreateNodeDialogOpen(false);
                                    setNewNodeName("");
                                    setNewNodeType("team");
                                }
                            }}
                            disabled={!newNodeName.trim()}
                        >
                            Create Node
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </main>
    );
}
