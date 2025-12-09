"use client";

import { Button } from "~/app/components/ui/button";
import { ArrowRight, Check, ChevronDown, Plus, X } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useEffect, useState } from "react";
import { Badge } from "~/app/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";

type Condition = WorkspaceNode<"trigger">["node"]["condition"];

const NodeName = (nodes: Record<string, WorkspaceNode>, uuid: string) => {
    if(uuid == "multyx") return "Multyx";
    const node = nodes[uuid];
    if(!node) return uuid;
    return node.nodeName;
}

const getAvailableEvents = (nodes: Record<string, WorkspaceNode>, uuid: string) => {
    // Support special globals
    if (uuid === "multyx") return ["initialize", "join", "leave", "update"];

    const node = nodes[uuid];
    if(!node) return [];

    if(node.nodeType === "team") {
        return ["join", "leave", "update", "initialize"];
    }
    if(node.nodeType === "function") {
        return ["return"];
    }
    if(node.nodeType === "signal") {
        return ["signal"];
    }
    if(node.nodeType === "client") {
        const clientNode = (node as WorkspaceNode<"client">).node;
        return ["join", "leave", "update", ...clientNode.controller];
    }
    if(node.nodeType === "state") {
        return ["truthy"];
    }
    return [];
}

function ConditionBlock({ condition, nodes, nodeId, conditionPath }: { 
    condition: Condition, 
    nodes: Record<string, WorkspaceNode>,
    nodeId: string,
    conditionPath: string[]
}) {
    const { editor } = useEditor();

    const SingleCondition = ({ condition, nodeUuid, path }: { condition: Condition, nodeUuid: string, path: string[] }) => {
        const [nodeNameOpen, setNodeNameOpen] = useState(false);
        const [stateOpen, setStateOpen] = useState(false);
        
        const availableEvents = getAvailableEvents(nodes, nodeUuid);
        
        // Basis node types that can be used in trigger conditions
        const basisNodeTypes = ["client", "team", "state", "function"];
        
        // Order nodes: team first, then client/multyx, then others
        const allNodeNames = [
            // Only include basis nodes
            ...Object.entries(nodes)
                .filter(([_, node]) => basisNodeTypes.includes(node.nodeType))
                .map(([uuid, node]) => ({ uuid, name: node.nodeName, type: node.nodeType })),
            // Client and Multyx
            { uuid: "multyx", name: "Multyx", type: "multyx" },
        ];

        const handleNodeSelect = (selectedUuid: string, path: string[]) => {
            const availableEvents = getAvailableEvents(nodes, selectedUuid);
            const defaultEvent = availableEvents[0] ?? "join";
            
            editor.updateTriggerCondition(nodeId, path, selectedUuid, defaultEvent);
            setNodeNameOpen(false);
            // Automatically open state selector after node selection
            setTimeout(() => setStateOpen(true), 100);
        }

        const handleEventSelect = (selectedEvent: string, path: string[]) => {
            editor.updateTriggerCondition(nodeId, path, condition.uuid, selectedEvent);
            setStateOpen(false);
        }

        return (
            <div
                key={nodeUuid + path.join("-")}
                className={`group border rounded-sm p-2 transition-colors cursor-pointer relative ${
                condition.positive
                    ? "border-green-500 bg-green-500/30 hover:bg-green-500/60"
                    : "border-red-500 bg-red-500/30 hover:bg-red-500/60"
            }`} 
                onClick={() => editor.updateTriggerCondition(nodeId, path, condition.uuid, condition.state, !condition.positive)}
            >
                <div className="font-medium flex flex-row items-center gap-2 justify-between">
                    <Popover open={nodeNameOpen} onOpenChange={setNodeNameOpen}>
                        <PopoverTrigger asChild className="flex-1" onClick={e => e.stopPropagation()}>
                            <Badge
                                id="trigger-condition-block-node-name-popover-trigger"
                                variant="outline" 
                                className="font-header text-sm text-black dark:text-white cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-between gap-1"
                            >
                                <span className="truncate">{NodeName(nodes, nodeUuid)}</span>
                                <ChevronDown className="w-3 h-3" />
                            </Badge>
                        </PopoverTrigger>
                        {/* HOLY SHIT I FUCKING HATE THIS DRIVER.JS DEVELOPER I HATE HIM FUCK HIM */}
                        {/* 2 FUCKING HOURS TRYNA GET A POPOVER VISIBLE */}
                        {/* FUCK YOU MEAN Z-INDEX 10000 FUCK YOU */}
                        <PopoverContent className="w-48 p-0 z-[10001] [&_*]:!pointer-events-auto" align="start">
                            <ScrollArea>
                                <div className="p-1">
                                    {allNodeNames.map((node, index) => (node.type === "trigger" ? <div key={index}></div> : 
                                        <div
                                            key={node.uuid + index}
                                            className={`flex items-center justify-between p-2 rounded-sm cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 ${
                                                node.uuid === nodeUuid ? "bg-blue-50 dark:bg-blue-900/20" : ""
                                            }`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleNodeSelect(node.uuid, path);
                                            }}
                                        >
                                            <span className="text-sm">{node.name}</span>
                                            {node.uuid === nodeUuid && <Check className="w-4 h-4 text-blue-600" />}
                                        </div>
                                    ))}
                                </div>
                                <ScrollBar orientation="vertical" className="w-1" />
                            </ScrollArea>
                        </PopoverContent>
                    </Popover>
                    
                    <ArrowRight className="size-4" />
                    
                    <Popover open={stateOpen} onOpenChange={setStateOpen}>
                        <PopoverTrigger asChild className="flex-1" onClick={e => e.stopPropagation()}>
                            <Badge 
                                variant="default" 
                                className="font-header text-sm text-white cursor-pointer hover:bg-blue-600 flex items-center justify-between gap-1"
                            >
                                {condition.state}
                                <ChevronDown className="w-3 h-3" />
                            </Badge>
                        </PopoverTrigger>
                        <PopoverContent className="w-32 p-0" align="start">
                            <div className="p-1">
                                {availableEvents.map((eventName: string, index) => (
                                    <div
                                        key={eventName + index}
                                        className={`flex items-center justify-between p-2 rounded-sm cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 ${
                                            eventName === condition.state ? "bg-blue-50 dark:bg-blue-900/20" : ""
                                        }`}
                                        onClick={e => {
                                            e.stopPropagation();
                                            handleEventSelect(eventName, path);
                                        }}
                                    >
                                        <span className="text-sm">{eventName}</span>
                                        {eventName === condition.state && <Check className="w-4 h-4 text-blue-600" />}
                                    </div>
                                ))}
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>
                
                {/* Trash can button - only visible on hover and not for single conditions */}
                {path.length > 0 && (
                    <div className="absolute -top-2 -right-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="hidden group-hover:flex h-4 w-4 p-1 rounded-full bg-red-500 text-white"
                            onClick={(e) => {
                                e.stopPropagation();
                                editor.removeTriggerCondition(nodeId, path);
                            }}
                        >
                            <X />
                        </Button>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
            <SingleCondition condition={condition} nodeUuid={condition.uuid} path={conditionPath} />
            
            {condition.and && (<>
                <div className="w-full flex flex-row items-center justify-center">
                    <span 
                        className="my-2 text-lg text-center w-full font-header cursor-pointer hover:underline"
                        onClick={() => editor.toggleTriggerConditionOperator(nodeId, [...conditionPath, "and"])}
                    >
                        and
                    </span>
                </div>
                {condition.and.and || condition.and.or
                    ? <ConditionBlock condition={condition.and} nodes={nodes} nodeId={nodeId} conditionPath={[...conditionPath, "and"]} />
                    : <SingleCondition condition={condition.and} nodeUuid={condition.and.uuid} path={[...conditionPath, "and"]} />
                }
            </>)}
            {condition.or && (<>
                <div className="w-full flex flex-row items-center justify-center">
                    <span 
                        className="my-2 text-lg text-center w-full font-header cursor-pointer hover:underline"
                        onClick={() => editor.toggleTriggerConditionOperator(nodeId, [...conditionPath, "or"])}
                    >
                        or
                    </span>
                </div>
                {condition.or.and || condition.or.or
                    ? <ConditionBlock condition={condition.or} nodes={nodes} nodeId={nodeId} conditionPath={[...conditionPath, "or"]} />
                    : <SingleCondition condition={condition.or} nodeUuid={condition.or.uuid} path={[...conditionPath, "or"]} />
                }
            </>)}
            
            {/* Plus button to add new condition - only show at deepest layer */}
            {!(condition.or ? condition.or.or ?? condition.or.and : condition.and ? condition.and.and ?? condition.and.or : false) && (
                <div className="w-full flex flex-row items-center justify-center mt-2">
                    <Button
                        variant="outline"
                        size="sm"
                        className="px-3 w-full rounded-sm bg-m-primary-ultrashallow/20 border-m-primary-ultrashallow text-m-primary-ultrashallow hover:bg-m-primary-ultrashallow/30"
                        onClick={() => editor.addTriggerCondition(nodeId, conditionPath)}
                    >
                        <Plus className="w-4 h-4" />
                    </Button>
                </div>
            )}
        </div>
    )
}

export default function TriggerModal({ node }: { node: WorkspaceNode<"trigger"> }) {
    const { state, editor } = useEditor();
    
    // Auto-add/remove Client context based on condition tree on mount/update
    useEffect(() => {
        const hasClientReference = (cond: Condition): boolean => {
            if (!cond) return false;
            // Check if the current condition references a client node
            if (state.nodes[cond.uuid]?.nodeType === "client") return true;
            // Check if the current condition references a state with perClient: true
            const node = state.nodes[cond.uuid];
            if (node?.nodeType === "state" && "perClient" in node.node && node.node.perClient) return true;
            // Recursively check and/or branches if they exist
            if (cond.and != null && hasClientReference(cond.and)) return true;
            if (cond.or != null && hasClientReference(cond.or)) return true;
            return false;
        };
        const referencesClient = hasClientReference(node.node.condition);
        if (referencesClient && !node.node.context) {
            editor.updateNode<"trigger">(node.nodeId, { node: { context: { name: "client", type: "Client" } } });
        }
        if (!referencesClient && node.node.context) {
            editor.updateNode<"trigger">(node.nodeId, { node: { context: undefined } });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [node.node.condition, node.node.context, state.nodes]);
    
    // If the node is not a trigger or the current node is not the node, return null
    if(!state.currentNode || node.nodeType != "trigger") return null;
    if(state.currentNode.nodeId != node.nodeId) return null;
    
    return (
        <div className="flex flex-col gap-3 p-3 w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <div className="flex flex-col gap-1">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Editing Trigger Node</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Runs when the condition is true</div>
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Condition</label>
                <ConditionBlock condition={node.node.condition} nodes={state.nodes} nodeId={node.nodeId} conditionPath={[]} />
            </div>

            <div className="grid gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400">Trigger on</label>
                <Select 
                    value={node.node.triggerOn ?? "frame"}
                    onValueChange={(value) => editor.updateTriggerTriggerOn(node.nodeId, value as "change" | "frame")}
                >
                    <SelectTrigger className="h-8">
                        <SelectValue placeholder="frame" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="change">Change</SelectItem>
                        <SelectItem value="frame">Frame</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {node.node.context && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Context: {node.node.context.name} ({node.node.context.type})
                </div>
            )}
        </div>
    );
}