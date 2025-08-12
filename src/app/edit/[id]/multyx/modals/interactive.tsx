"use client";

import type { EditorState, EditorStateAPI } from "../reducer/types";
import { Button } from "~/app/components/ui/button";
import { Check, Pencil, Plus, Trash2, Settings } from "lucide-react";
import { WorkspaceNode } from "~/server/db/schema";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "~/app/components/ui/accordion";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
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
import { WorkspacePluginList } from "~/lib/types";
import { useEffect, useState, useRef } from "react";
import Editor from "@monaco-editor/react";
import { Input } from "~/app/components/ui/input";
import NodeNameEditor from "../components/nodenameeditor";
import StateNameEditor from "../components/statenameeditor";
import { useEditor } from "../reducer/provider";
import nightOwl from "../../nightowl.json";

export default function InteractiveModal({ node }: { node: WorkspaceNode<"interactive"> }) {
    const { state, editor } = useEditor();
    
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;
    
    // Get the current node data from the editor state to ensure we have the latest data
    const currentNode = state.nodes[node.nodeId] as WorkspaceNode<"interactive">;
    if (!currentNode) return null;
    
    // Local state for editing plugin settings
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedPlugin, setSelectedPlugin] = useState<string>(currentNode.node.plugin?.name || "none");
    const [pluginCode, setPluginCode] = useState<string>("");
    const [jsonError, setJsonError] = useState<string>("");
    const monacoEditorRef = useRef<any>(null);
    
    // Local state for theme
    const darkModeRef = useRef(false); // Theme of the editor
    
    // Initialize plugin code when dialog opens
    useEffect(() => {
        if (isDialogOpen) {
            setSelectedPlugin(currentNode.node.plugin?.name || "none");
            if (currentNode.node.plugin?.settings) {
                setPluginCode(JSON.stringify(currentNode.node.plugin.settings, null, 2));
            } else {
                // If no plugin is selected, show empty object
                // If a plugin is selected but no settings, generate defaults
                if (currentNode.node.plugin?.name) {
                    const defaultSettings = generateDefaultSettings(currentNode.node.plugin.name);
                    setPluginCode(JSON.stringify(defaultSettings, null, 2));
                } else {
                    setPluginCode("{}");
                }
            }
            setJsonError("");
        }
    }, [isDialogOpen, currentNode.node.plugin]);
    
    // Update the theme when the user toggles dark mode
    useEffect(() => {
        const observer = new MutationObserver(() => {
            darkModeRef.current = document.documentElement.classList.contains("dark");
            monacoEditorRef.current?.updateOptions({
                theme: darkModeRef.current ? "nightowl" : "vs"
            });
        });
        observer.observe(document.documentElement, { attributes: true });
    }, []);
    
    // Validate JSON
    const validateJSON = (jsonString: string) => {
        try {
            JSON.parse(jsonString);
            setJsonError("");
            return true;
        } catch (error) {
            setJsonError("Invalid JSON format");
            return false;
        }
    };
    
    // Generate default settings for a plugin
    const generateDefaultSettings = (pluginName: string) => {
        const pluginDef = WorkspacePluginList.find(p => p.name === pluginName);
        if (!pluginDef) return {};
        
        const defaults: Record<string, any> = {};
        pluginDef.settings.forEach(setting => {
            if (setting.type === "number") {
                // Set more meaningful defaults based on setting name
                if (setting.name.includes("minPlayers")) {
                    defaults[setting.name] = 2;
                } else if (setting.name.includes("maxPlayers")) {
                    defaults[setting.name] = 8;
                } else if (setting.name.includes("Timeout") || setting.name.includes("timeout")) {
                    defaults[setting.name] = 30;
                } else {
                    defaults[setting.name] = 0;
                }
            } else if (setting.type === "enum" && setting.options) {
                defaults[setting.name] = setting.options[0];
            }
        });
        return defaults;
    };

    const handlePluginChange = (newPlugin: string) => {
        setSelectedPlugin(newPlugin);
        
        // Generate default settings for the new plugin
        if (newPlugin !== "none") {
            const defaultSettings = generateDefaultSettings(newPlugin);
            setPluginCode(JSON.stringify(defaultSettings, null, 2));
        } else {
            setPluginCode("{}");
        }
        
        // Update the plugin in the editor
        if (newPlugin === "none") {
            editor.updatePluginSettings(node.nodeId, undefined);
        } else {
            const pluginDef = WorkspacePluginList.find(p => p.name === newPlugin);
            if (pluginDef) {
                const defaultSettings = generateDefaultSettings(newPlugin);
                editor.updatePluginSettings(node.nodeId, {
                    name: newPlugin as any,
                    settings: defaultSettings
                } as any);
            }
        }
    };

    const updatePluginSettings = () => {
        if (!validateJSON(pluginCode)) return;
        
        try {
            const settings = JSON.parse(pluginCode);
            const pluginDef = WorkspacePluginList.find(p => p.name === selectedPlugin);
            
            if (selectedPlugin === "none") {
                editor.updatePluginSettings(node.nodeId, undefined);
            } else if (pluginDef) {
                editor.updatePluginSettings(node.nodeId, {
                    name: selectedPlugin as any,
                    settings: settings
                } as any);
            }
            
            setIsDialogOpen(false);
        } catch (error) {
            console.error("Failed to update plugin settings:", error);
        }
    };

    const formatPluginSettings = (settings: Record<string, any>) => {
        return JSON.stringify(settings, null, 2);
    };

    const highlightJSON = (jsonString: string) => {
        try {
            const parsed = JSON.parse(jsonString);
            return JSON.stringify(parsed, null, 2);
        } catch {
            return jsonString;
        }
    };

    const handleEditorDidMount = (editor: any, monaco: any) => {
        monacoEditorRef.current = editor;
        
        // Set up JSON validation
        monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
            validate: true,
            allowComments: false,
            schemas: []
        });
        
        // Set the theme
        monaco.editor.defineTheme('nightowl', nightOwl as any);
        darkModeRef.current = document.documentElement.classList.contains("dark");
        monaco.editor.setTheme(darkModeRef.current ? "nightowl" : "vs");
    };

    useEffect(() => {
        editor.openCode(node.node.events.initialize.uuid);
    }, [node.node.events.initialize.uuid]);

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
                                Are you sure you want to delete "{state.currentNode?.nodeName}"? This action cannot be undone.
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
                <Accordion type="multiple" className="w-full mt-auto" defaultValue={["states", "events", "plugin"]}>
                    <AccordionItem value="plugin">
                        <AccordionTrigger className="font-semibold text-lg">Plugin</AccordionTrigger>
                        <AccordionContent>
                            <div className="flex flex-col gap-2 p-2">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex flex-col gap-1">
                                        {currentNode.node.plugin ? (
                                            <span className="font-medium mr-auto">Utilizing <span className="text-m-accent-light">{currentNode.node.plugin.name}</span></span>
                                        ) : (
                                            <span className="font-medium mr-auto">No Plugin Selected</span>
                                        )}
                                    </div>
                                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button variant="outline" className="dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800" size="sm">
                                                <Settings className="w-4 h-4 mr-2" />
                                                {currentNode.node.plugin ? "Edit Plugin" : "Add Plugin"}
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="sm:max-w-[700px] dark:bg-m-black/70 dark:text-white">
                                            <DialogHeader>
                                                <DialogTitle>Edit Plugin Settings</DialogTitle>
                                            </DialogHeader>
                                            
                                            <div className="flex flex-col gap-4 py-4 h-full">
                                                <div className="flex flex-col gap-2">
                                                    <label className="text-sm font-header">Plugin Type</label>
                                                    <Select value={selectedPlugin} onValueChange={handlePluginChange}>
                                                        <SelectTrigger>
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="none">None</SelectItem>
                                                            {WorkspacePluginList.map(plugin => (
                                                                <SelectItem key={plugin.name} value={plugin.name}>
                                                                    {plugin.name}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                
                                                {selectedPlugin !== "none" && (
                                                    <div className="flex flex-col gap-2 flex-1">
                                                        <div className="flex flex-row gap-2 items-end justify-between h-12">
                                                            <label className="text-sm font-header">JSON Settings</label>
                                                            {jsonError && (
                                                                <div className="text-red-500 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded border border-red-200 dark:border-red-800">
                                                                    {jsonError}
                                                                </div>
                                                            )}
                                                        </div>
                                                        
                                                        <div className="border rounded-md overflow-hidden flex-1 min-h-72">
                                                            <Editor
                                                                height="100%"
                                                                defaultLanguage="json"
                                                                theme={darkModeRef.current ? "nightowl" : "vs"}
                                                                value={pluginCode}
                                                                onChange={(value) => {
                                                                    setPluginCode(value || "");
                                                                    if (value) validateJSON(value);
                                                                }}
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
                                                )}
                                            </div>
                                            
                                            <DialogFooter>
                                                <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="dark:bg-m-black">
                                                    Cancel
                                                </Button>
                                                <Button 
                                                    className="dark:bg-m-accent dark:text-m-black dark:hover:bg-m-white transition-colors duration-300" 
                                                    onClick={updatePluginSettings}
                                                    disabled={selectedPlugin !== "none" && !!jsonError}
                                                >
                                                    Update Plugin
                                                </Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                                
                                {/* Display current plugin and settings */}
                                { currentNode.node.plugin && <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                                    {Object.entries(currentNode.node.plugin.settings).length === 0 ? (
                                        <div className="text-gray-500 text-sm italic">No settings configured</div>
                                    ) : (
                                        <div className="rounded-sm p-2 bg-m-primary-shallow/20 border border-m-primary-shallow/50">
                                            <pre 
                                                className="text-sm font-mono text-gray-600 dark:text-gray-400 whitespace-pre-wrap overflow-x-auto"
                                                dangerouslySetInnerHTML={{ 
                                                    __html: highlightJSON(formatPluginSettings(currentNode.node.plugin.settings)) 
                                                }}
                                            />
                                        </div>
                                    )}
                                </div>}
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
                                                                Are you sure you want to delete the state "{key}"? This action cannot be undone.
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