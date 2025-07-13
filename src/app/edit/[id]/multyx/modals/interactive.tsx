"use client";

import { EditorState, EditorStateDispatch } from "../editor";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "~/app/components/ui/resizable";
import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import { WorkspaceNode } from "~/server/db/schema";

export default function InteractiveModal({ node, editorState, editorStateDispatch }: { node: WorkspaceNode, editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    // If the node is not a function or the current node is not the node, return null
    if(!editorState.current || node.nodeType != "interactive") return null;
    if(editorState.current.nodeId != node.nodeId) return null;
    
    return (
        <ResizablePanelGroup direction="vertical" className="h-full w-full">
            <ResizablePanel minSize={10}>
                <div className="flex flex-row gap-2 p-4 items-center justify-between h-18">
                    <h1 className="flex flex-row gap-2 items-center truncate">
                        <span className="text-2xl font-semibold">
                            {editorState.current.nodeName}
                        </span>
                        <span className="text-gray-500 font-medium capitalize">Interactive</span>
                    </h1>
                    <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => editorStateDispatch({ action: "delete", content: editorState.current!.nodeId })}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                </div>
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel className="h-full" minSize={6}>
                <div className="h-full w-full">
                    <Tabs defaultValue="overview">
                        <TabsList>
                            <TabsTrigger value="overview">Overview</TabsTrigger>
                            <TabsTrigger value="methods">Methods</TabsTrigger>
                            <TabsTrigger value="settings">Settings</TabsTrigger>
                        </TabsList>
                        <TabsContent value="overview">
                            <div className="h-full w-full">
                                hello
                            </div>
                        </TabsContent>
                        <TabsContent value="methods">
                            <div className="h-full w-full">
                                hello2
                            </div>
                        </TabsContent>
                        <TabsContent value="settings">
                            <div className="h-full w-full">
                                hello3
                            </div>
                        </TabsContent>
                    </Tabs>
                </div>
            </ResizablePanel>
        </ResizablePanelGroup>
    );
}