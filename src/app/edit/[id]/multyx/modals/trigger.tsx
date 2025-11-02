"use client";

import { Button } from "~/app/components/ui/button";
import { ArrowRight, Trash2, Check, ChevronDown, Plus, X } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useEffect, useState } from "react";
import { Badge } from "~/app/components/ui/badge";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import { Input } from "~/app/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Accordion, AccordionTrigger, AccordionContent, AccordionItem } from "~/app/components/ui/accordion";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "~/app/components/ui/tabs";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "~/app/components/ui/select";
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
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import { isWorkflowNode } from "../utils";

type Condition = WorkspaceNode<"trigger">["node"]["condition"];

const NodeName = (nodes: Record<string, WorkspaceNode>, uuid: string) => {
    if(uuid == "multyx") return "Multyx";
    const node = nodes[uuid];
    if(!node) return uuid;
    return ("nodeName" in node ? node.nodeName : (node as any).nodeId) ?? uuid;
}

const getAvailableEvents = (nodes: Record<string, WorkspaceNode>, uuid: string) => {
    // Support special globals
    if (uuid === "multyx") return ["join", "leave", "update"];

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
        
        // Order nodes: team first, then client/multyx, then others
        const allNodeNames = [
            // Team nodes first
            ...Object.entries(nodes)
                .map(([uuid, node]) => ({ uuid, name: ("nodeName" in node ? node.nodeName : (node as any).nodeId) ?? uuid, type: node.nodeType })),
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
                                variant="outline" 
                                className="font-header text-sm text-black dark:text-white cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-between gap-1"
                            >
                                <span className="truncate">{NodeName(nodes, nodeUuid)}</span>
                                <ChevronDown className="w-3 h-3" />
                            </Badge>
                        </PopoverTrigger>
                        <PopoverContent className="w-48 p-0" align="start">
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

// Truth table component
function TruthTable({ condition, nodes }: { condition: Condition, nodes: Record<string, WorkspaceNode> }) {
    // Extract all unique conditions from the condition tree
    const extractConditions = (condition: Condition): Array<{ uuid: string, state: string, positive: boolean }> => {
        const conditions: Array<{ uuid: string, state: string, positive: boolean }> = [];
        
        const traverse = (cond: Condition) => {
            conditions.push({ uuid: cond.uuid, state: cond.state, positive: cond.positive });
            if (cond.and) traverse(cond.and);
            if (cond.or) traverse(cond.or);
        };
        
        traverse(condition);
        
        // Remove duplicates based on uuid and state combination
        const uniqueConditions = conditions.filter((condition, index, self) => 
            index === self.findIndex(c => c.uuid === condition.uuid && c.state === condition.state)
        );
        
        return uniqueConditions;
    };

    // Evaluate condition tree with given variable values
    const evaluateCondition = (condition: Condition, variables: Record<string, boolean>): boolean => {
        const conditionKey = `${condition.uuid}:${condition.state}`;
        const value = variables[conditionKey] ?? false;
        const result = condition.positive ? value : !value;
        
        if (condition.and) {
            return result && evaluateCondition(condition.and, variables);
        }
        if (condition.or) {
            return result || evaluateCondition(condition.or, variables);
        }
        
        return result;
    };

    // Generate all possible combinations (up to 24)
    const generateCombinations = (conditions: Array<{ uuid: string, state: string, positive: boolean }>) => {
        const maxCombinations = Math.min(24, Math.pow(2, conditions.length));
        const combinations: Array<Record<string, boolean>> = [];
        
        for (let i = 0; i < maxCombinations; i++) {
            const combination: Record<string, boolean> = {};
            conditions.forEach((cond, index) => {
                const conditionKey = `${cond.uuid}:${cond.state}`;
                combination[conditionKey] = (i & (1 << index)) !== 0;
            });
            combinations.push(combination);
        }
        
        return combinations;
    };

    const conditions = extractConditions(condition);
    const combinations = generateCombinations(conditions);
    
    // Filter combinations that make the trigger true
    const trueCombinations = combinations.filter(combo => evaluateCondition(condition, combo));

    if (conditions.length === 0) {
        return <div className="text-gray-500">No conditions to evaluate</div>;
    }

    if (trueCombinations.length === 0) {
        return <div className="text-gray-500">No combinations make this trigger true</div>;
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="text-sm text-gray-600">
                Showing the {trueCombinations.length} combination{trueCombinations.length == 1 ? "" : "s"} that call{trueCombinations.length == 1 ? "s" : ""} the trigger
            </div>
            <div className="flex flex-col gap-2">
                {trueCombinations.map((combo, index) => (
                    <div key={index} className="bg-m-primary-ultrashallow/20 rounded-sm p-3">
                        <div className="text-sm font-medium text-m-black dark:text-m-white mb-2">
                            Combination {index + 1}
                        </div>
                        <div className="flex flex-col gap-1">
                            {conditions.map((cond) => {
                                const conditionKey = `${cond.uuid}:${cond.state}`;
                                const isTrue = combo[conditionKey];
                                return (
                                    <div
                                        key={conditionKey}
                                        className={`border rounded-sm p-2 text-sm ${
                                            isTrue
                                                ? "border-green-500 bg-green-500/30"
                                                : "border-red-500 bg-red-500/30"
                                        }`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium">{NodeName(nodes, cond.uuid)}</span>
                                            <ArrowRight className="w-3 h-3" />
                                            <span className="font-medium">{cond.state}</span>
                                            <span className={`ml-auto text-xs font-medium ${
                                                isTrue ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"
                                            }`}>
                                                {isTrue ? "TRUE" : "FALSE"}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function TriggerModal({ node }: { node: WorkspaceNode<"trigger"> }) {
    const { state, editor } = useEditor();
    
    // Auto-add/remove Client context based on condition tree on mount/update
    useEffect(() => {
        const hasClientReference = (cond: any): boolean => {
            if (!cond) return false;
            if (cond.uuid === "client") return true;
            return hasClientReference(cond.and) || hasClientReference(cond.or);
        };
        const referencesClient = hasClientReference(node.node.condition);
        if (referencesClient && !node.node.context) {
            editor.updateNode(node.nodeId, {
                node: {
                    context: { name: "Client", type: "Client" }
                } as any
            });
        }
        if (!referencesClient && node.node.context) {
            editor.updateNode(node.nodeId, {
                node: {
                    context: undefined
                } as any
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [node.node.condition, node.node.context]);
    
    // If the node is not a trigger or the current node is not the node, return null
    if(!state.currentNode || node.nodeType != "trigger") return null;
    if(state.currentNode.nodeId != node.nodeId) return null;
    
    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full">
            { /* Title for trigger */}
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <NodeNameEditor 
                        nodeId={state.currentNode.nodeId} 
                        nodeName={"Trigger"}
                    >
                        <span className="text-2xl font-semibold">
                            Trigger
                        </span>
                    </NodeNameEditor>
                    <span className="text-gray-500 font-medium">Trigger</span>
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
                                Are you sure you want to delete &quot;Trigger&quot;? This action cannot be undone.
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

            {/* Condition */}
            <Accordion type="multiple" defaultValue={["condition", "truthTable", "triggerOn"]}>
                <AccordionItem value="condition">
                    <AccordionTrigger className="font-semibold text-lg">Condition</AccordionTrigger>
                    <AccordionContent>
                        <div className="text-sm text-gray-600 mb-2">
                            The trigger will call if this condition is true
                        </div>
                        <ConditionBlock condition={node.node.condition} nodes={state.nodes} nodeId={node.nodeId} conditionPath={[]} />
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="truthTable">
                    <AccordionTrigger className="font-semibold text-lg">Truth Table</AccordionTrigger>
                    <AccordionContent>
                        <TruthTable condition={node.node.condition} nodes={state.nodes} />
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="triggerOn">
                    <AccordionTrigger className="font-semibold text-lg">Trigger On</AccordionTrigger>
                    <AccordionContent>
                        <div className="text-sm text-gray-600 mb-2">
                            Choose when this trigger should execute
                        </div>
                        <Tabs 
                            value={node.node.triggerOn ?? "frame"}
                            onValueChange={(value) => editor.updateTriggerTriggerOn(node.nodeId, value as "change" | "frame")}
                        >
                            <TabsList className="w-full flex gap-2 bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 rounded-md">
                                <TabsTrigger value="change" className="flex-1 text-xs sm:text-sm rounded-sm data-[state=active]:bg-white">Change</TabsTrigger>
                                <TabsTrigger value="frame" className="flex-1 text-xs sm:text-sm rounded-sm data-[state=active]:bg-white">Frame</TabsTrigger>
                            </TabsList>
                            <TabsContent value="change" className="mt-2">
                                <div className="text-sm text-gray-500">
                                    Execute the code only once when the condition changes from false to true
                                </div>
                            </TabsContent>
                            <TabsContent value="frame" className="mt-2">
                                <div className="text-sm text-gray-500">
                                    Execute the code every frame that the condition is true
                                </div>
                            </TabsContent>
                        </Tabs>
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="context">
                    <AccordionTrigger className="font-semibold text-lg">Context Block</AccordionTrigger>
                    <AccordionContent>
                        <div className="text-sm text-gray-600 mb-2">
                            Context block contains data from Client node if any condition involves it
                        </div>
                        {node.node.context ? (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label htmlFor="context-name" className="text-sm font-medium">Context Name</label>
                                    <Input
                                        id="context-name"
                                        value={node.node.context.name}
                                        onChange={(e) => editor.updateNode(node.nodeId, {
                                            node: {
                                                ...node.node,
                                                context: {
                                                    name: e.target.value,
                                                    type: node.node.context!.type
                                                }
                                            }
                                        })}
                                        placeholder="Client"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label htmlFor="context-type" className="text-sm font-medium">Context Type</label>
                                    <Input
                                        id="context-type"
                                        value={node.node.context.type}
                                        onChange={(e) => editor.updateNode(node.nodeId, {
                                            node: {
                                                ...node.node,
                                                context: {
                                                    name: node.node.context!.name,
                                                    type: e.target.value
                                                }
                                            }
                                        })}
                                        placeholder="Client"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="text-sm text-gray-500">
                                No context block - add a condition involving Client node to enable this
                            </div>
                        )}
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="then">
                    <AccordionTrigger className="font-semibold text-lg">Then</AccordionTrigger>
                    <AccordionContent>
                        <div className="text-sm text-gray-600 mb-2">
                            Choose the next workflow step when this trigger's condition is true
                        </div>
                        <Select 
                            value={node.node.then ?? "none"}
                            onValueChange={(value) => editor.updateNode(node.nodeId, {
                                node: {
                                    ...node.node,
                                    then: value === "none" ? undefined : value
                                }
                            })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="No next step (finish workflow)" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">No next step (finish workflow)</SelectItem>
                                {Object.values(state.nodes)
                                    .filter(n => isWorkflowNode(n.nodeType))
                                    .map((workflowNode) => (
                                        <SelectItem key={workflowNode.nodeId} value={workflowNode.nodeId}>
                                            {workflowNode.nodeType.charAt(0).toUpperCase() + workflowNode.nodeType.slice(1)}
                                        </SelectItem>
                                    ))}
                            </SelectContent>
                        </Select>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>
    );
}