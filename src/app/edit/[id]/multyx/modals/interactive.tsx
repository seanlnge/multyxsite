"use client";

import type { EditorState, EditorStateAPI } from "../reducer/types";
import { Button } from "~/app/components/ui/button";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { WorkspaceNode } from "~/server/db/schema";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "~/app/components/ui/accordion";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";

export default function InteractiveModal({ node, state, editor }: { node: WorkspaceNode<"interactive">, state: EditorState, editor: EditorStateAPI }) {
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;
    
    return (<ScrollArea className="h-full w-full">
        <div className="flex flex-col h-full w-full gap-2 p-4">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <span className="text-2xl font-semibold">
                        {state.currentNode.nodeName}
                    </span>
                    <span className="text-gray-500 font-medium capitalize">Interactive</span>
                </h1>
                <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => editor.delete(state.currentNode!.nodeId)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
            </div>
            <div className="flex flex-col h-full w-full gap-2">
                <Accordion type="multiple" className="w-full mt-auto" defaultValue={["events"]}>
                    <AccordionItem value="events">
                        <AccordionTrigger className="font-semibold text-lg">Events</AccordionTrigger>
                        <AccordionContent>
                            <ScrollArea>
                                <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                                    {Object.entries(node.node.events).map(([key, value], index) => (
                                        <div key={index} className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                                            <span className="text-sm font-medium">{key}</span>
                                            <Button variant="ghost" size="icon" className="hover:bg-blue-500/10 ml-auto" onClick={() => editor.openCode(value)}>
                                                <Pencil className="w-4 h-4 text-blue-500" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="m-0 p-1 hover:bg-red-500/10">
                                                <Trash2 className="m-0 w-4 h-4 text-red-500" />
                                            </Button>
                                        </div>
                                    ))}
                                    
                                    <div className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border border-m-accent-light/50 bg-m-accent-light/30">
                                        <span className="text-sm font-medium">New Event</span>
                                        <Button variant="ghost" size="icon" className="hover:bg-green-500/10">
                                            <Plus className="w-4 h-4 text-green-500" />
                                        </Button>
                                    </div>
                                </div>    
                            </ScrollArea>
                        </AccordionContent>
                    </AccordionItem>
                    {/* <AccordionItem value="methods">
                        <AccordionTrigger className="font-semibold text-lg">Methods</AccordionTrigger>
                        <AccordionContent>
                                <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                                    {Object.entries(node.node.).map(([key, value], index) => (
                                        <div key={index} className="flex flex-row gap-1 items-center p-1 pl-2 rounded-sm border border-m-primary-light/50 bg-m-primary-shallow/20">
                                            <span className="text-sm font-medium">{key}</span>
                                            <Button variant="ghost" size="icon" className="ml-auto hover:bg-black/10 dark:hover:bg-white/10" onClick={() => editor.persist(value)}>
                                                {state.codes[value]?.persistent ? <Check className="w-4 h-4 text-black dark:text-white" /> : <Plus className="w-4 h-4 text-black dark:text-white" />}
                                            </Button>
                                            <Button variant="ghost" size="icon" className="hover:bg-blue-500/10" onClick={() => editor.openCode(value)}>
                                                <Pencil className="w-4 h-4 text-blue-500" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                        </AccordionContent>
                    </AccordionItem> */}
                </Accordion>
            </div>
        </div>
        <ScrollBar orientation="vertical" className="w-1" />
    </ScrollArea>);
}