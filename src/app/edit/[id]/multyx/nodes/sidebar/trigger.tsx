"use client";

import { EditorState, EditorStateDispatch } from "../../editor";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "~/app/components/ui/resizable";
import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";
import { WorkspaceTrigger } from "~/lib/templates";
import CodeEditor from "./editor";

export default function TriggerSidebar({ editorState, editorStateDispatch }: { editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    if(!editorState.current) return null;
    const node = editorState.current.node as WorkspaceTrigger;
    
    return (
        <ResizablePanelGroup direction="vertical" className="h-full w-full">
            <ResizablePanel minSize={10}>
                <div className="flex flex-row gap-2 p-4 items-center justify-between h-18">
                    <h1 className="flex flex-row gap-2 items-center truncate">
                        <span className="text-2xl font-semibold">
                            {editorState.current.nodeName}
                        </span>
                        <span className="text-gray-500 font-medium capitalize">Trigger</span>
                    </h1>
                    <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => editorStateDispatch({ action: "delete", content: editorState.current!.nodeId })}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                </div>
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel className="h-full" minSize={6}>
                <Tabs defaultValue="code">
                    <TabsList>
                        <TabsTrigger value="condition">Condition</TabsTrigger>
                        <TabsTrigger value="code">Code</TabsTrigger>
                    </TabsList>
                    <TabsContent value="condition">
                        <div className="h-full w-full">
                            hello
                        </div>
                    </TabsContent>
                    <TabsContent value="code">
                        <div className="h-full w-full">
                            <CodeEditor codeUuid={node.code} editorState={editorState} editorStateDispatch={editorStateDispatch} />
                        </div>
                    </TabsContent>
                </Tabs>
            </ResizablePanel>
        </ResizablePanelGroup>
    );
}