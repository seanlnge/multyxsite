"use client";

import { Button } from "~/app/components/ui/button";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { WorkspaceNode } from "../reducer/types";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "~/app/components/ui/accordion";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { Badge } from "~/app/components/ui/badge";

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
    const [selectedCategory, setSelectedCategory] = useState<string>("Mouse Events");
    const [customKey, setCustomKey] = useState<string>("");
    
    const addInput = (input: string) => {
        if (!currentNode.node.controller.includes(input)) {
            const updatedController = [...currentNode.node.controller, input];
            // Update the node in the editor state
            const updatedNode = { ...currentNode, node: { ...currentNode.node, controller: updatedController } };
            const updatedNodes = { ...state.nodes, [node.nodeId]: updatedNode };
            // Dispatch the update
            editor.updateNode(node.nodeId, updatedNode);
        }
        setIsDialogOpen(false);
    };

    const removeInput = (input: string) => {
        const updatedController = currentNode.node.controller.filter(i => i !== input);
        const updatedNode = { ...currentNode, node: { ...currentNode.node, controller: updatedController } };
        editor.updateNode(node.nodeId, updatedNode);
    };

    const addCustomKey = () => {
        const key = customKey.toLowerCase().trim();
        if (key && !currentNode.node.controller.includes(key)) {
            addInput(key);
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
                                        <DialogContent className="sm:max-w-[500px] dark:bg-m-black/70 dark:text-white">
                                            <DialogHeader>
                                                <DialogTitle>Add Input Event</DialogTitle>
                                            </DialogHeader>
                                            
                                            <div className="flex flex-col gap-4 py-4">
                                                <div className="flex flex-col gap-2">
                                                    <label className="text-sm font-medium">Category</label>
                                                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                                                        <SelectTrigger>
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {Object.keys(INPUT_EVENTS).map(category => (
                                                                <SelectItem key={category} value={category}>
                                                                    {category}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                
                                                <div className="flex flex-col gap-2">
                                                    <label className="text-sm font-medium">Available Inputs</label>
                                                    <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                                                        {INPUT_EVENTS[selectedCategory as keyof typeof INPUT_EVENTS]?.map(input => (
                                                            <Button
                                                                key={input}
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => addInput(input)}
                                                                disabled={currentNode.node.controller.includes(input)}
                                                                className="justify-start"
                                                            >
                                                                {input}
                                                                {currentNode.node.controller.includes(input) && (
                                                                    <Badge variant="secondary" className="ml-auto text-xs">
                                                                        Added
                                                                    </Badge>
                                                                )}
                                                            </Button>
                                                        ))}
                                                    </div>
                                                </div>
                                                
                                                <div className="flex flex-col gap-2">
                                                    <label className="text-sm font-medium">Custom Key</label>
                                                    <div className="flex gap-2">
                                                        <input
                                                            type="text"
                                                            placeholder="Enter custom key (e.g., 'w', 'a', 's', 'd')"
                                                            value={customKey}
                                                            onChange={(e) => setCustomKey(e.target.value)}
                                                            className="flex-1 px-3 py-2 border border-gray-300 rounded-md dark:bg-slate-800 dark:border-slate-600 dark:text-white"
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
                                            </div>
                                            
                                            <DialogFooter>
                                                <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="dark:bg-m-black">
                                                    Cancel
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
                                                        onClick={() => removeInput(input)}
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