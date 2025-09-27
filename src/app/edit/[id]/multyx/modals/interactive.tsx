"use client";

import { Button } from "~/app/components/ui/button";
import { Pencil, Plus, Trash2, Settings, } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "~/app/components/ui/accordion";
import { ScrollArea } from "~/app/components/ui/scroll-area";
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
import { useEffect, useState, useRef } from "react";
import Editor, { type Monaco } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import { Input } from "~/app/components/ui/input";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import StateNameEditor from "~/app/components/editor/statenameeditor";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import nightOwl from "~/app/edit/[id]/nightowl.json";
import { variableName } from "~/app/edit/[id]/multyx/utils";

export default function InteractiveModal({ node }: { node: WorkspaceNode<"interactive"> }) {
    const { state, editor } = useEditor();
    
    // Local state for schema modal
    const [isSchemaDialogOpen, setIsSchemaDialogOpen] = useState(false);
    const [schemaCode, setSchemaCode] = useState<string>("");
    const monacoEditorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const modelRef = useRef<editor.ITextModel | null>(null);
    
    // Local state for theme
    const darkModeRef = useRef(false);
    
    // Get the current node data from the editor state to ensure we have the latest data
    const currentNode = state.nodes[node.nodeId] as WorkspaceNode<"interactive">;
    
    // Initialize schema code when dialog opens and cleanup when it closes
    useEffect(() => {
        if (isSchemaDialogOpen && currentNode?.node.schema) {
            setSchemaCode(currentNode.node.schema);
        } else if (isSchemaDialogOpen && currentNode && !currentNode.node.schema) {
            // Generate interface name from node name
            const interfaceName = variableName(currentNode.nodeName, true);
            setSchemaCode(`interface ${interfaceName} {\n\tself: {\n\t\t// Define the schema for ${currentNode.nodeName}.self\n\t};\n}`);
        } else {
            // Clean up Monaco model when dialog closes to prevent conflicts
            if (modelRef.current) {
                modelRef.current.dispose();
                modelRef.current = null;
            }
            monacoEditorRef.current = null;
        }
    }, [isSchemaDialogOpen, currentNode, currentNode?.node.schema, currentNode?.nodeName]);
    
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

    useEffect(() => {
        if(state.currentNode && state.currentNode.nodeId === node.nodeId) {
            editor.openCode(node.node.events.initialize.uuid);
        }
    }, [editor, node.node.events.initialize.uuid, state.currentNode, node.nodeId]);
    
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;
    
    if (!currentNode) return null;
    
    // Initialize schema code
    if (!schemaCode) {
        setSchemaCode(currentNode.node.schema ?? "");
    }
    
    // Schema modal handlers
    const handleSchemaSave = () => {
        editor.updateSchema(node.nodeId, schemaCode);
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
                    <NodeNameEditor nodeId={state.currentNode.nodeId} nodeName={state.currentNode.nodeName}>
                        <span className="text-2xl font-semibold">
                            {state.currentNode.nodeName}
                        </span>
                    </NodeNameEditor>
                    <span className="text-gray-500 font-medium capitalize">Interactive</span>
                </div>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="hover:bg-red-500/10">
                            <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete Node</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to delete &quot;{state.currentNode?.nodeName}&quot;? This action cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                                onClick={() => editor.delete(currentNode.nodeId)}
                                className="bg-red-500 hover:bg-red-600"
                            >
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
            <div className="flex flex-col h-full w-full gap-2">
                <Accordion type="multiple" className="w-full mt-auto" defaultValue={["states", "events", "schema"]}>
                    <AccordionItem value="schema">
                        <AccordionTrigger className="font-semibold text-lg">Schema</AccordionTrigger>
                        <AccordionContent>
                            <div className="flex flex-col gap-2 p-2">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex flex-col gap-1">
                                        <span className="text-sm text-gray-500">Define the structure of the shared data</span>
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
                                                {currentNode.node.schema}
                                            </pre>
                                        </div>
                                    ) : (
                                        <div className="text-gray-500 text-sm italic p-2">No schema defined</div>
                                    )}
                                </div>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="states">
                        <AccordionTrigger className="font-semibold text-lg">States</AccordionTrigger>
                        <AccordionContent>
                            <div className="flex flex-col gap-2 p-2">
                                {/* Add new state section */}
                                <div className="flex flex-row gap-2 items-center justify-between p-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                                    <Input 
                                        placeholder="New state name..."
                                        className="flex-1"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                const input = e.target as HTMLInputElement;
                                                const stateName = input.value.trim();
                                                if (stateName && !currentNode.node.states[stateName]) {
                                                    editor.addInteractiveState(node.nodeId, stateName);
                                                    input.value = '';
                                                }
                                            }
                                        }}
                                    />
                                    <Button 
                                        variant="outline" 
                                        size="sm"
                                        onClick={(e) => {
                                            const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                                            const stateName = input.value.trim();
                                            if (stateName && !currentNode.node.states[stateName]) {
                                                editor.addInteractiveState(node.nodeId, stateName);
                                                input.value = '';
                                            }
                                        }}
                                        className="dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                                    >
                                        <Plus className="w-4 h-4 mr-2" />
                                        Add State
                                    </Button>
                                </div>
                                
                                <ScrollArea>
                                    <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                                        {Object.entries(currentNode.node.states).map(([key, value], index) => (
                                            <div key={index} className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                                                <StateNameEditor currentStateName={key} nodeId={node.nodeId}>
                                                    <span className="text-sm font-medium">{key}</span>
                                                </StateNameEditor>
                                                <Button variant="ghost" size="icon" className="hover:bg-blue-500/10 ml-auto" onClick={() => editor.openCode(value.uuid)}>
                                                    <Pencil className="w-4 h-4 text-blue-500" />
                                                </Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="hover:bg-red-500/10">
                                                            <Trash2 className="w-4 h-4 text-red-500" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Delete State</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Are you sure you want to delete the state &quot;{key}&quot;? This action cannot be undone.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction 
                                                                onClick={() => editor.deleteInteractiveState(node.nodeId, key)}
                                                                className="bg-red-500 hover:bg-red-600"
                                                            >
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        ))}
                                        
                                        {Object.keys(currentNode.node.states || {}).length === 0 && (
                                            <div className="text-gray-500 text-sm italic p-2">No states defined</div>
                                        )}
                                    </div>
                                </ScrollArea>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="events">
                        <AccordionTrigger className="font-semibold text-lg">Events</AccordionTrigger>
                        <AccordionContent>
                            <ScrollArea>
                                <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                                    {Object.entries(currentNode.node.events).map(([key, value], index) => (
                                        <div key={index} className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                                            <span className="text-sm font-medium capitalize">{key}</span>
                                            <Button variant="ghost" size="icon" className="hover:bg-blue-500/10 ml-auto" onClick={() => editor.openCode(value.uuid)}>
                                                <Pencil className="w-4 h-4 text-blue-500" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>    
                            </ScrollArea>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>
        </div>
    );
}