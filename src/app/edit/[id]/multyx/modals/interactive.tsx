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
import { WorkspacePluginList, type WorkspacePlugin } from "~/lib/types";
import { useEffect, useState, useRef } from "react";
import Editor from "@monaco-editor/react";
import { Input } from "~/app/components/ui/input";

export default function InteractiveModal({ node, state, editor }: { node: WorkspaceNode<"interactive">, state: EditorState, editor: EditorStateAPI }) {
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
    
    // Local state for adding new events
    const [newEventName, setNewEventName] = useState<string>("");
    const [isAddingEvent, setIsAddingEvent] = useState<boolean>(false);
    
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
                } else if (setting.name.includes("cooldown")) {
                    defaults[setting.name] = 1;
                } else if (setting.name.includes("maxMessages")) {
                    defaults[setting.name] = 100;
                } else if (setting.name.includes("maxMessageLength")) {
                    defaults[setting.name] = 200;
                } else {
                    defaults[setting.name] = 0;
                }
            } else if (setting.type === "enum" && setting.options) {
                defaults[setting.name] = setting.options[0];
            }
        });
        return defaults;
    };
    
    // Handle plugin selection change
    const handlePluginChange = (newPlugin: string) => {
        setSelectedPlugin(newPlugin);
        if (newPlugin === "none") {
            setPluginCode("{}");
        } else {
            const defaultSettings = generateDefaultSettings(newPlugin);
            setPluginCode(JSON.stringify(defaultSettings, null, 2));
        }
        setJsonError("");
    };
    
    // Get current plugin definition
    const currentPluginDef = WorkspacePluginList.find(p => p.name === selectedPlugin);
    
    // Update plugin settings
    const updatePluginSettings = () => {
        if (selectedPlugin === "none") {
            editor.updatePluginSettings(currentNode.nodeId, undefined);
        } else if (currentPluginDef) {
            if (!validateJSON(pluginCode)) {
                return; // Don't update if JSON is invalid
            }
            
            try {
                const settings = JSON.parse(pluginCode);
                const plugin: WorkspacePlugin = {
                    name: currentPluginDef.name as any,
                    settings: settings
                } as WorkspacePlugin;
                editor.updatePluginSettings(currentNode.nodeId, plugin);
                setIsDialogOpen(false);
            } catch (error) {
                console.error("Invalid JSON:", error);
                setJsonError("Failed to parse JSON");
            }
        } else {
            setIsDialogOpen(false);
        }
    };
    
    // Format plugin settings for display
    const formatPluginSettings = (settings: Record<string, any>) => {
        return JSON.stringify(settings, null, 2);
    };
    
    // Simple JSON syntax highlighter for display
    const highlightJSON = (jsonString: string) => {
        return jsonString
            .replace(/"([^"]+)":/g, '<span class="text-blue-600 dark:text-blue-400">"$1"</span>:')
            .replace(/: "([^"]+)"/g, ': <span class="text-green-600 dark:text-green-400">"$1"</span>')
            .replace(/: (\d+)/g, ': <span class="text-orange-600 dark:text-orange-400">$1</span>')
            .replace(/: (true|false|null)/g, ': <span class="text-purple-600 dark:text-purple-400">$1</span>')
            .replace(/([{}[\],])/g, '<span class="text-gray-500 dark:text-gray-400">$1</span>');
    };
    
    // Handle Monaco editor mount
    const handleEditorDidMount = (editor: any, monaco: any) => {
        monacoEditorRef.current = editor;
        
        // Set the theme
        monaco.editor.defineTheme('nightowl', {
            base: 'vs-dark',
            inherit: true,
            rules: [],
            colors: {}
        });
        
        const isDark = document.documentElement.classList.contains("dark");
        monaco.editor.setTheme(isDark ? "nightowl" : "vs");
    };
    
    // Handle adding a new event
    const handleAddEvent = () => {
        if (newEventName.trim() && !currentNode.node.events[newEventName.trim()]) {
            editor.addInteractiveEvent(currentNode.nodeId, newEventName.trim());
            setNewEventName("");
            setIsAddingEvent(false);
        }
    };
    
    // Handle removing an event
    const handleRemoveEvent = (eventName: string) => {
        editor.removeInteractiveEvent(currentNode.nodeId, eventName);
    };
    
    // Handle key press for adding event
    const handleEventKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            handleAddEvent();
        } else if (e.key === "Escape") {
            setIsAddingEvent(false);
            setNewEventName("");
        }
    };
    
    return (<ScrollArea className="h-full w-full">
        <div className="flex flex-col h-full w-full gap-2 p-4">
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <span className="text-2xl font-semibold">
                        {state.currentNode.nodeName}
                    </span>
                    <span className="text-gray-500 font-medium capitalize">Interactive</span>
                </h1>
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
                <Accordion type="multiple" className="w-full mt-auto" defaultValue={["events", "plugin"]}>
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
                                        <DialogContent className="sm:max-w-[700px] dark:bg-m-primary-blueshift dark:text-violet-200 dark:border-m-primary-shallowultralight">
                                            <DialogHeader>
                                                <DialogTitle>Edit Plugin Settings</DialogTitle>
                                            </DialogHeader>
                                            
                                            <div className="flex flex-col gap-4 py-4 h-full">
                                                <div className="flex flex-col gap-2">
                                                    <label className="text-sm font-medium">Plugin Type</label>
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
                                                            <label className="text-sm font-medium">JSON Settings</label>
                                                            {jsonError && (
                                                                <div className="text-red-500 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded border border-red-200 dark:border-red-800">
                                                                    {jsonError}
                                                                </div>
                                                            )}
                                                        </div>
                                                        
                                                        <div className="border rounded-md overflow-hidden flex-1 min-h-96">
                                                            <Editor
                                                                height="100%"
                                                                defaultLanguage="json"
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
                                                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                                                    Cancel
                                                </Button>
                                                <Button 
                                                    className="dark:bg-m-primary-shallowdark dark:text-m-white dark:hover:bg-m-black" 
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
                    <AccordionItem value="events">
                        <AccordionTrigger className="font-semibold text-lg">Events</AccordionTrigger>
                        <AccordionContent>
                            <ScrollArea>
                                <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                                    {Object.entries(currentNode.node.events).map(([key, value], index) => (
                                        <div key={index} className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                                            <span className="text-sm font-medium">{key}</span>
                                            <Button variant="ghost" size="icon" className="hover:bg-blue-500/10 ml-auto" onClick={() => editor.openCode(value)}>
                                                <Pencil className="w-4 h-4 text-blue-500" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="m-0 p-1 hover:bg-red-500/10" onClick={() => handleRemoveEvent(key)}>
                                                <Trash2 className="m-0 w-4 h-4 text-red-500" />
                                            </Button>
                                        </div>
                                    ))}
                                    
                                    {isAddingEvent ? (
                                        <div className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border border-m-accent-light/50 bg-m-accent-light/30">
                                            <Input
                                                value={newEventName}
                                                onChange={(e) => setNewEventName(e.target.value)}
                                                onKeyDown={handleEventKeyPress}
                                                placeholder="Enter event name..."
                                                className="flex-1 text-sm"
                                                autoFocus
                                            />
                                            <Button variant="ghost" size="icon" className="hover:bg-green-500/10" onClick={handleAddEvent}>
                                                <Check className="w-4 h-4 text-green-500" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="hover:bg-gray-500/10" onClick={() => { setIsAddingEvent(false); setNewEventName(""); }}>
                                                <Trash2 className="w-4 h-4 text-gray-500" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="flex flex-row gap-2 items-center justify-between p-1 pl-2 rounded-sm border border-m-accent-light/50 bg-m-accent-light/30">
                                            <span className="text-sm font-medium">New Event</span>
                                            <Button variant="ghost" size="icon" className="hover:bg-green-500/10" onClick={() => setIsAddingEvent(true)}>
                                                <Plus className="w-4 h-4 text-green-500" />
                                            </Button>
                                        </div>
                                    )}
                                </div>    
                            </ScrollArea>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>
        </div>
        <ScrollBar orientation="vertical" className="w-1" />
    </ScrollArea>);
}