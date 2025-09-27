"use client";

import { Button } from "~/app/components/ui/button";
import { Pencil, Plus, Trash2, Settings } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "~/app/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogTrigger,
} from "~/app/components/ui/dialog";
// AlertDialog components are imported but not used
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import { useState, useEffect, useRef } from "react";
import Editor, { type Monaco } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import nightOwl from "~/app/edit/[id]/nightowl.json";
// variableName is imported but not used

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
    
    // Local state for adding new inputs
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [customKey, setCustomKey] = useState<string>("");
    const [selectedInputs, setSelectedInputs] = useState<string[]>([]);
    
    // Local state for schema modal
    const [isSchemaDialogOpen, setIsSchemaDialogOpen] = useState(false);
    const [schemaCode, setSchemaCode] = useState<string>("");
    const monacoEditorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const modelRef = useRef<editor.ITextModel | null>(null);
    
    // Local state for theme
    const darkModeRef = useRef(false);
    
    // Get the current node data from the editor state to ensure we have the latest data
    const currentNode = state.nodes[node.nodeId] as WorkspaceNode<"client">;
    
    // Initialize schema code when dialog opens and cleanup when it closes
    useEffect(() => {
        if (isSchemaDialogOpen && currentNode?.node.schema) {
            setSchemaCode(currentNode.node.schema);
        } else if (isSchemaDialogOpen && !currentNode?.node.schema) {
            // Generate interface name from node name
            setSchemaCode(`interface ClientSchema {\n\tself: {\n\t\t// Define the schema for Client.self\n\t};\n}`);
        } else {
            // Clean up Monaco model when dialog closes to prevent conflicts
            if (modelRef.current) {
                modelRef.current.dispose();
                modelRef.current = null;
            }
            monacoEditorRef.current = null;
        }
    }, [isSchemaDialogOpen, currentNode?.node.schema]);
    
    // Update the theme when the user toggles dark mode
    useEffect(() => {
        const observer = new MutationObserver(() => {
            darkModeRef.current = document.documentElement.classList.contains("dark");
            monacoEditorRef.current?.updateOptions({
                theme: darkModeRef.current ? "nightowl" : "vs"
            });
        });
        observer.observe(document.documentElement, { attributes: true });
        
        return () => observer.disconnect();
    }, []);

    // Cleanup on component unmount
    useEffect(() => {
        return () => {
            if (modelRef.current) {
                modelRef.current.dispose();
                modelRef.current = null;
            }
            monacoEditorRef.current = null;
        };
    }, []);
    
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;
    
    if (!currentNode) return null;
    
    // Update state when currentNode changes
    if (selectedInputs.length === 0) {
        setSelectedInputs(currentNode.node.controller);
    }
    if (!schemaCode) {
        setSchemaCode(currentNode.node.schema ?? "");
    }
    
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

    // Schema modal handlers
    const handleSchemaSave = () => {
        editor.updateClientSchema(node.nodeId, schemaCode);
        setIsSchemaDialogOpen(false);
    };
    
    const handleSchemaCancel = () => {
        setSchemaCode(currentNode.node.schema ?? "");
        setIsSchemaDialogOpen(false);
    };
    
    const handleEditorDidMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
        monacoEditorRef.current = editor;
        
        // Create a separate TypeScript worker for this editor instance to avoid conflicts
        // Use a unique URI scheme for this editor's models
        const model = editor.getModel();
        if (model) {
            // Dispose the default model and create a new one with a unique URI
            const currentValue = model.getValue();
            model.dispose();
            
            const uniqueUri = monaco.Uri.parse(`inmemory://schema-editor-${Date.now()}.d.ts`);
            const newModel = monaco.editor.createModel(currentValue, 'typescript', uniqueUri);
            editor.setModel(newModel);
            modelRef.current = newModel;
        }
        
        // Set the theme (but avoid touching global TypeScript config)
        monaco.editor.defineTheme('nightowl', nightOwl as editor.IStandaloneThemeData);
        darkModeRef.current = document.documentElement.classList.contains("dark");
        monaco.editor.setTheme(darkModeRef.current ? "nightowl" : "vs");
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
                <Accordion type="multiple" className="w-full mt-auto" defaultValue={["schema", "events", "controller"]}>
                    <AccordionItem value="schema">
                        <AccordionTrigger className="font-semibold text-lg">Schema</AccordionTrigger>
                        <AccordionContent>
                            <div className="flex flex-col gap-2 p-2">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex flex-col gap-1">
                                        <span className="text-sm text-gray-500">Define the structure of the client data</span>
                                    </div>
                                    <Dialog open={isSchemaDialogOpen} onOpenChange={setIsSchemaDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button 
                                                variant="outline" 
                                                className="dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800" 
                                                size="sm"
                                            >
                                                <Settings className="w-4 h-4 mr-2" />
                                                {currentNode.node.schema ? "Edit Schema" : "Create Schema"}
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="sm:max-w-[700px] dark:bg-m-black dark:text-white">
                                            <DialogHeader>
                                                <DialogTitle>Edit Schema</DialogTitle>
                                            </DialogHeader>
                                            
                                            <div className="flex flex-col gap-4 py-4 h-full">
                                                <div className="flex flex-col gap-2 flex-1">
                                                    <label className="text-sm font-header">TypeScript Schema</label>
                                                    <div className="border rounded-md overflow-hidden flex-1 min-h-72">
                                                        <Editor
                                                            height="100%"
                                                            defaultLanguage="typescript"
                                                            theme={darkModeRef.current ? "nightowl" : "vs"}
                                                            value={schemaCode}
                                                            onChange={(value) => setSchemaCode(value ?? "")}
                                                            onMount={handleEditorDidMount}
                                                            options={{
                                                                minimap: { enabled: false },
                                                                scrollBeyondLastLine: false,
                                                                fontSize: 14,
                                                                lineNumbers: "on",
                                                                roundedSelection: false,
                                                                automaticLayout: true,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            <DialogFooter>
                                                <Button variant="outline" onClick={handleSchemaCancel} className="dark:bg-m-black">
                                                    Cancel
                                                </Button>
                                                <Button 
                                                    className="dark:bg-m-accent dark:text-m-black dark:hover:bg-m-white transition-colors duration-300" 
                                                    onClick={handleSchemaSave}
                                                >
                                                    Save Schema
                                                </Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                                
                                {/* Display current schema */}
                                <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                                    {currentNode.node.schema ? (
                                        <div className="rounded-sm p-2 bg-m-primary-shallow/20 border border-m-primary-shallow/50">
                                            <pre className="text-sm font-mono text-gray-600 dark:text-gray-400 whitespace-pre-wrap overflow-x-auto">
                                                {currentNode.node.schema ?? ""}
                                            </pre>
                                        </div>
                                    ) : (
                                        <div className="text-gray-500 text-sm italic p-2">No schema defined</div>
                                    )}
                                </div>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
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