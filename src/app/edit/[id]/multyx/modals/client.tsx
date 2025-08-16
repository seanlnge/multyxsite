"use client";

import { Button } from "~/app/components/ui/button";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { WorkspaceNode } from "../reducer/types";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "~/app/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogTrigger,
} from "~/app/components/ui/dialog";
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
import { useState } from "react";

import { Badge } from "~/app/components/ui/badge";
import { Input } from "~/app/components/ui/input";

// Input events from multyx.ts
const INPUT_EVENTS = {
    "Mouse Events": [
        "mousemove",
        "mousedown", 
        "mouseup"
    ],
    "Key Events": [
        "keydown",
        "keyhold",
        "keyup", 
        "keypress"
    ],
    "Modifier Keys": [
        "Shift",
        "Alt",
        "Tab",
        "Control", 
        "Enter",
        "Escape",
        "Delete",
        "Space",
        "CapsLock"
    ],
    "Side-Specific Keys": [
        "ShiftLeft",
        "ShiftRight",
        "ControlLeft",
        "ControlRight",
        "AltLeft",
        "AltRight"
    ],
    "Arrow Keys": [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft", 
        "ArrowRight"
    ]
};

export default function ClientModal({ node }: { node: WorkspaceNode<"client"> }) {
    const { state, editor } = useEditor();
    
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;
    
    // Get the current node data from the editor state to ensure we have the latest data
    const currentNode = state.nodes[node.nodeId] as WorkspaceNode<"client">;
    if (!currentNode) return null;
    
    // Local state for adding new inputs
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [customKey, setCustomKey] = useState<string>("");
    const [selectedInputs, setSelectedInputs] = useState<string[]>(currentNode.node.controller);
    
    const toggleInput = (input: string) => {
        setSelectedInputs(prev => 
            prev.includes(input) 
                ? prev.filter(i => i !== input)
                : [...prev, input]
        );
    };

    const handleSave = () => {
        editor.updateClientController(node.nodeId, selectedInputs);
        setIsDialogOpen(false);
    };

    const handleCancel = () => {
        setSelectedInputs(currentNode.node.controller);
        setIsDialogOpen(false);
    };

    const addCustomKey = () => {
        const keys = customKey.toLowerCase().trim().split("");
        if (keys.length) {
            const newKeys = keys.filter(key => !selectedInputs.includes(key));
            setSelectedInputs(prev => [...prev, ...newKeys]);
            setCustomKey("");
        }
    };

    return (
        <div className="flex flex-col h-full w-full gap-2 p-4">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <div className="flex flex-row gap-2 items-center">
                    <span className="text-2xl font-semibold font-header">
                        Client
                    </span>
                    <span className="text-gray-500 font-medium capitalize">Client</span>
                </div>
            </div>
            
            <div className="flex flex-col h-full w-full gap-2">
                <Accordion type="multiple" className="w-full mt-auto" defaultValue={["events", "controller"]}>
                    <AccordionItem value="events">
                        <AccordionTrigger className="font-semibold text-lg">Events</AccordionTrigger>
                        <AccordionContent>
                            <ScrollArea>
                                <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                                    <div className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                                        <span className="text-sm font-medium">Join</span>
                                        <Button variant="ghost" size="icon" className="hover:bg-blue-500/10 ml-auto" onClick={() => editor.openCode(currentNode.node.join.uuid)}>
                                            <Pencil className="w-4 h-4 text-blue-500" />
                                        </Button>
                                    </div>
                                    <div className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                                        <span className="text-sm font-medium">Leave</span>
                                        <Button variant="ghost" size="icon" className="hover:bg-blue-500/10 ml-auto" onClick={() => editor.openCode(currentNode.node.leave.uuid)}>
                                            <Pencil className="w-4 h-4 text-blue-500" />
                                        </Button>
                                    </div>
                                    <div className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                                        <span className="text-sm font-medium">Update</span>
                                        <Button variant="ghost" size="icon" className="hover:bg-blue-500/10 ml-auto" onClick={() => editor.openCode(currentNode.node.update.uuid)}>
                                            <Pencil className="w-4 h-4 text-blue-500" />
                                        </Button>
                                    </div>
                                </div>    
                            </ScrollArea>
                        </AccordionContent>
                    </AccordionItem>
                    
                    <AccordionItem value="controller">
                        <AccordionTrigger className="font-semibold text-lg">Controller</AccordionTrigger>
                        <AccordionContent>
                            <div className="flex flex-col gap-2 p-2">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="font-medium">Input Events</div>
                                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button variant="outline" size="sm" className="dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
                                                <Plus className="w-4 h-4 mr-2" />
                                                Add Input
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="sm:max-w-[800px] dark:bg-m-black dark:text-white">
                                            <DialogHeader>
                                                <DialogTitle>Add Controller Inputs</DialogTitle>
                                            </DialogHeader>
                                            
                                            <div className="flex flex-col gap-4 py-4">
                                                <div className="flex flex-col gap-2">
                                                    <label className="text-sm font-medium font-header">Available Inputs</label>
                                                    <Tabs defaultValue="Mouse Events" className="w-full flex flex-row gap-2" orientation="vertical">
                                                        <TabsList className="h-auto w-48 flex-col bg-m-primary-shallow/20 border border-m-primary-light/50">
                                                            {Object.keys(INPUT_EVENTS).map(category => (
                                                                <TabsTrigger 
                                                                    key={category} 
                                                                    value={category} 
                                                                    className="w-full justify-start text-sm data-[state=active]:bg-m-primary data-[state=active]:text-m-white data-[state=inactive]:text-gray-400 data-[state=inactive]:hover:text-gray-300 data-[state=inactive]:hover:bg-m-primary-shallow/30"
                                                                >
                                                                    {category}
                                                                </TabsTrigger>
                                                            ))}
                                                        </TabsList>
                                                        <div className="flex-1">
                                                            {Object.keys(INPUT_EVENTS).map(category => (
                                                                <TabsContent key={category} value={category} className="mt-0">
                                                                    <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                                                                        {INPUT_EVENTS[category as keyof typeof INPUT_EVENTS]?.map(input => (
                                                                            <Button
                                                                                key={input}
                                                                                variant="outline"
                                                                                size="sm"
                                                                                onClick={() => toggleInput(input)}
                                                                                className={`justify-start bg-m-primary-shallow/20 border-m-primary-light/50 hover:bg-m-primary-shallow/30 ${
                                                                                    selectedInputs.includes(input) 
                                                                                        ? 'bg-m-primary text-m-white border-m-primary hover:bg-m-primary/80' 
                                                                                        : ''
                                                                                }`}
                                                                            >
                                                                                {input}
                                                                            </Button>
                                                                        ))}
                                                                    </div>
                                                                </TabsContent>
                                                            ))}
                                                        </div>
                                                    </Tabs>
                                                </div>
                                                
                                                <div className="flex flex-col gap-2">
                                                    <label className="text-sm font-medium font-header">Custom Key</label>
                                                    <div className="flex gap-2">
                                                        <Input
                                                            type="text"
                                                            placeholder="Enter custom key (e.g., 'w', 'a', 's', 'd')"
                                                            value={customKey}
                                                            onChange={(e) => setCustomKey(e.target.value)}
                                                            className="flex-1 px-2 py-1 border bg-m-primary-shallow/20 border-m-primary-light/50"
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter') {
                                                                    addCustomKey();
                                                                }
                                                            }}
                                                        />
                                                        <Button onClick={addCustomKey} disabled={!customKey.trim()}>
                                                            Add
                                                        </Button>
                                                    </div>
                                                </div>

                                                {/* Selected Inputs Display */}
                                                {selectedInputs.length > 0 && (
                                                    <div className="flex flex-col gap-2">
                                                        <label className="text-sm font-medium font-header">Selected Inputs</label>
                                                        <div className="flex gap-2 pb-2">
                                                            {selectedInputs.map((input, index) => (
                                                                <Button
                                                                    key={index}
                                                                    variant="outline"
                                                                    size="sm"
                                                                    onClick={() => toggleInput(input)}
                                                                    className="justify-start bg-m-primary text-m-white border-m-primary hover:bg-m-primary/80"
                                                                >
                                                                    {input}
                                                                </Button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                            
                                            <DialogFooter className="gap-2">
                                                <Button variant="outline" onClick={handleCancel} className="dark:bg-m-black">
                                                    Cancel
                                                </Button>
                                                <Button onClick={handleSave} className="text-m-black bg-m-accent hover:bg-m-accent/90">
                                                    Save
                                                </Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                                
                                <ScrollArea>
                                    <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                                        {currentNode.node.controller.length === 0 ? (
                                            <div className="text-gray-500 text-sm italic p-2">No input events configured</div>
                                        ) : (
                                            currentNode.node.controller.map((input, index) => (
                                                <div key={index} className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                                                    <span className="text-sm font-medium">{input}</span>
                                                    <Button 
                                                        variant="ghost" 
                                                        size="icon" 
                                                        className="hover:bg-red-500/10"
                                                        onClick={() => {
                                                            const updatedController = currentNode.node.controller.filter(i => i !== input);
                                                            editor.updateClientController(node.nodeId, updatedController);
                                                        }}
                                                    >
                                                        <Trash2 className="w-4 h-4 text-red-500" />
                                                    </Button>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </ScrollArea>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>
        </div>
    );
}