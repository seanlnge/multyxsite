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
import NodeNameEditor from "../components/NodeNameEditor";
import { useEditor } from "../reducer/provider";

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
    };

    const handleAddEvent = () => {
        if (newEventName.trim() && !currentNode.node.events[newEventName.trim()]) {
            editor.addInteractiveEvent(node.nodeId, newEventName.trim());
            setNewEventName("");
            setIsAddingEvent(false);
        }
    };

    const handleRemoveEvent = (eventName: string) => {
        editor.removeInteractiveEvent(node.nodeId, eventName);
    };

    const handleEventKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            handleAddEvent();
        } else if (e.key === "Escape") {
            setIsAddingEvent(false);
            setNewEventName("");
        }
    };

    useEffect(() => {
        editor.openCode(node.node.code.uuid);
    }, [node.node.code.uuid]);

    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full">
            {/* Header */}
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <NodeNameEditor 
                        nodeId={state.currentNode.nodeId} 
                        nodeName={state.currentNode.nodeName} 
                    >
                        <span className="text-2xl font-semibold">
                            {state.currentNode.nodeName}
                        </span>
                    </NodeNameEditor>
                    <span className="text-gray-500 font-medium">Interactive</span>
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
                                onClick={() => editor.delete(state.currentNode!.nodeId)}
                                className="bg-red-500 hover:bg-red-600"
                            >
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>

            {/* Plugin Configuration */}
            <Accordion type="multiple" defaultValue={["plugin", "events"]}>
                <AccordionItem value="plugin">
                    <AccordionTrigger className="font-semibold text-lg">Plugin Configuration</AccordionTrigger>
                    <AccordionContent>
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-medium">Plugin</label>
                                <Select value={selectedPlugin} onValueChange={handlePluginChange}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">No Plugin</SelectItem>
                                        {WorkspacePluginList.map((plugin) => (
                                            <SelectItem key={plugin.name} value={plugin.name}>
                                                {plugin.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {selectedPlugin !== "none" && (
                                <div className="flex flex-col gap-2">
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium">Plugin Settings</label>
                                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                                            <DialogTrigger asChild>
                                                <Button variant="outline" size="sm">
                                                    <Settings className="w-4 h-4 mr-2" />
                                                    Edit Settings
                                                </Button>
                                            </DialogTrigger>
                                            <DialogContent className="sm:max-w-[600px] h-[500px]">
                                                <DialogHeader>
                                                    <DialogTitle>Edit Plugin Settings</DialogTitle>
                                                </DialogHeader>
                                                <div className="flex flex-col gap-4 flex-1">
                                                    <div className="flex-1">
                                                        <Editor
                                                            height="400px"
                                                            defaultLanguage="json"
                                                            value={pluginCode}
                                                            onChange={(value) => setPluginCode(value || "")}
                                                            onMount={handleEditorDidMount}
                                                            options={{
                                                                minimap: { enabled: false },
                                                                fontSize: 12,
                                                                lineNumbers: "on",
                                                                scrollBeyondLastLine: false,
                                                                automaticLayout: true
                                                            }}
                                                        />
                                                    </div>
                                                    {jsonError && (
                                                        <div className="text-red-500 text-sm">{jsonError}</div>
                                                    )}
                                                </div>
                                                <DialogFooter>
                                                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                                                        Cancel
                                                    </Button>
                                                    <Button onClick={updatePluginSettings}>
                                                        Save Settings
                                                    </Button>
                                                </DialogFooter>
                                            </DialogContent>
                                        </Dialog>
                                    </div>
                                    
                                    {currentNode.node.plugin?.settings && (
                                        <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-md">
                                            <pre className="text-xs overflow-auto">
                                                {highlightJSON(formatPluginSettings(currentNode.node.plugin.settings))}
                                            </pre>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </AccordionContent>
                </AccordionItem>

                <AccordionItem value="events">
                    <AccordionTrigger className="font-semibold text-lg">Events</AccordionTrigger>
                    <AccordionContent>
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">Custom Events</span>
                                {!isAddingEvent ? (
                                    <Button 
                                        variant="outline" 
                                        size="sm" 
                                        onClick={() => setIsAddingEvent(true)}
                                    >
                                        <Plus className="w-4 h-4 mr-2" />
                                        Add Event
                                    </Button>
                                ) : (
                                    <div className="flex gap-2">
                                        <Input
                                            value={newEventName}
                                            onChange={(e) => setNewEventName(e.target.value)}
                                            onKeyDown={handleEventKeyPress}
                                            placeholder="Event name"
                                            className="w-32"
                                            autoFocus
                                        />
                                        <Button size="sm" onClick={handleAddEvent}>
                                            <Check className="w-4 h-4" />
                                        </Button>
                                        <Button 
                                            variant="outline" 
                                            size="sm" 
                                            onClick={() => {
                                                setIsAddingEvent(false);
                                                setNewEventName("");
                                            }}
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </Button>
                                    </div>
                                )}
                            </div>

                            <ScrollArea className="h-48">
                                <div className="flex flex-col gap-2">
                                    {Object.keys(currentNode.node.events).map((eventName) => (
                                        <div key={eventName} className="flex items-center justify-between p-2 bg-gray-100 dark:bg-gray-800 rounded-md">
                                            <span className="font-mono text-sm">{eventName}</span>
                                            <Button 
                                                variant="ghost" 
                                                size="sm" 
                                                onClick={() => handleRemoveEvent(eventName)}
                                                className="text-red-500 hover:text-red-700"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    ))}
                                    {Object.keys(currentNode.node.events).length === 0 && (
                                        <div className="text-gray-500 text-sm italic text-center py-4">
                                            No custom events defined
                                        </div>
                                    )}
                                </div>
                                <ScrollBar />
                            </ScrollArea>
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>
    );
}