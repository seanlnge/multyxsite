"use client";

import { Button } from "~/app/components/ui/button";
import { ArrowRight, Trash2, Check, ChevronDown, Plus } from "lucide-react";
import { WorkspaceNode } from "~/server/db/schema";
import { useEffect, useState } from "react";
import { Badge } from "~/app/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Accordion, AccordionTrigger, AccordionContent, AccordionItem } from "~/app/components/ui/accordion";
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
import type { EditorState, EditorStateAPI } from "../reducer/types";

type Condition = WorkspaceNode<"trigger">["node"]["condition"];

function ConditionBlock({ condition, nodes, editor, nodeId, conditionPath }: { 
    condition: Condition, 
    nodes: { [key: string]: WorkspaceNode },
    editor: EditorStateAPI,
    nodeId: string,
    conditionPath: string[]
}) {
    const NodeName = (uuid: string) => {
        if(uuid == "client") return "Client";
        if(uuid == "multyx") return "Multyx";
        return nodes[uuid]?.nodeName ?? uuid;
    }

    const getAvailableEvents = (uuid: string) => {
        if(uuid === "client" || uuid === "multyx") {
            return ["join", "leave", "update"];
        }
        const node = nodes[uuid];
        if(node?.nodeType === "interactive") {
            return ["join", "leave", "update", "initialize", ...Object.keys((node as WorkspaceNode<"interactive">).node.events)];
        }
        if(node?.nodeType === "function" || node?.nodeType === "trigger") {
            return ["before call", "after call"];
        }
        return [];
    }

    const SingleCondition = ({ condition, nodeUuid, path }: { condition: Condition, nodeUuid: string, path: string[] }) => {
        const [nodeNameOpen, setNodeNameOpen] = useState(false);
        const [stateOpen, setStateOpen] = useState(false);
        const [isHovered, setIsHovered] = useState(false);
        
        const availableEvents = getAvailableEvents(nodeUuid);
        
        // Order nodes: interactive first, then client/multyx, then others
        const allNodeNames = [
            // Interactive nodes first
            ...Object.entries(nodes)
                .filter(([_, node]) => node.nodeType === "interactive")
                .map(([uuid, node]) => ({ uuid, name: node.nodeName, type: node.nodeType })),
            // Client and Multyx
            { uuid: "client", name: "Client", type: "client" },
            { uuid: "multyx", name: "Multyx", type: "multyx" },
            // Other nodes (functions, triggers)
            ...Object.entries(nodes)
                .filter(([_, node]) => node.nodeType !== "interactive")
                .map(([uuid, node]) => ({ uuid, name: node.nodeName, type: node.nodeType }))
        ];

        const handleNodeSelect = (selectedUuid: string, path: string[]) => {
            const availableEvents = getAvailableEvents(selectedUuid);
            const defaultEvent = availableEvents[0] || "join";
            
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
                className={`border rounded-sm p-2 transition-colors cursor-pointer relative ${
                condition.positive
                    ? "border-green-500 bg-green-500/30 hover:bg-green-500/60"
                    : "border-red-500 bg-red-500/30 hover:bg-red-500/60"
            }`} 
                onClick={() => editor.updateTriggerCondition(nodeId, path, condition.uuid, condition.state, !condition.positive)}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                <div className="font-medium flex flex-row items-center gap-2 justify-between">
                    <Popover open={nodeNameOpen} onOpenChange={setNodeNameOpen}>
                        <PopoverTrigger asChild className="flex-1" onClick={e => e.stopPropagation()}>
                            <Badge 
                                variant="outline" 
                                className="font-header text-sm text-black dark:text-white cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-between gap-1"
                            >
                                <span className="truncate">{NodeName(nodeUuid)}</span>
                                <ChevronDown className="w-3 h-3" />
                            </Badge>
                        </PopoverTrigger>
                        <PopoverContent className="w-48 p-0" align="start">
                            <ScrollArea className="h-64">
                                <div className="p-1">
                                    {allNodeNames.map((node) => (
                                        <div
                                            key={node.uuid}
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
                                {availableEvents.map((eventName: string) => (
                                    <div
                                        key={eventName}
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
                {isHovered && path.length > 0 && (
                    <div className="absolute -bottom-2 -right-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 rounded-full bg-red-500/35 hover:bg-red-500 transition-colors duration-300 hover:text-white text-white/35"
                            onClick={(e) => {
                                e.stopPropagation();
                                editor.removeTriggerCondition(nodeId, path);
                            }}
                        >
                            <Trash2 className="w-3 h-3" />
                        </Button>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="w-full p-2 rounded-sm bg-m-primary-ultrashallow/20">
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
                    ? <ConditionBlock condition={condition.and} nodes={nodes} editor={editor} nodeId={nodeId} conditionPath={[...conditionPath, "and"]} />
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
                    ? <ConditionBlock condition={condition.or} nodes={nodes} editor={editor} nodeId={nodeId} conditionPath={[...conditionPath, "or"]} />
                    : <SingleCondition condition={condition.or} nodeUuid={condition.or.uuid} path={[...conditionPath, "or"]} />
                }
            </>)}
            
            {/* Plus button to add new condition - only show at deepest layer */}
            {!(condition.or ? condition.or.or || condition.or.and : condition.and ? condition.and.and || condition.and.or : false) && (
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
function TruthTable({ condition, nodes }: { condition: Condition, nodes: { [key: string]: WorkspaceNode } }) {
    const NodeName = (uuid: string) => {
        if(uuid == "client") return "Client";
        if(uuid == "multyx") return "Multyx";
        return nodes[uuid]?.nodeName ?? uuid;
    }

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
    const evaluateCondition = (condition: Condition, variables: { [key: string]: boolean }): boolean => {
        const conditionKey = `${condition.uuid}:${condition.state}`;
        const value = variables[conditionKey] || false;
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
        const combinations: Array<{ [key: string]: boolean }> = [];
        
        for (let i = 0; i < maxCombinations; i++) {
            const combination: { [key: string]: boolean } = {};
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
                Showing the {trueCombinations.length} combination{trueCombinations.length == 1 ? "" : "s"} that call the trigger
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
                                            <span className="font-medium">{NodeName(cond.uuid)}</span>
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

export default function TriggerModal({ node, state, editor }: { node: WorkspaceNode<"trigger">, state: EditorState, editor: EditorStateAPI }) {
    // If the node is not a trigger or the current node is not the node, return null
    if(!state.currentNode || node.nodeType != "trigger") return null;
    if(state.currentNode.nodeId != node.nodeId) return null;

    const [conditionQuantity, setConditionQuantity] = useState(0);

    // Find the number of conditions 
    useEffect(() => {
        const recurse = (condition: Condition): number => {
            const ands = condition.and ? recurse(condition.and) : 0;
            const or = condition.or ? recurse(condition.or) : 0;
            return 1 + ands + or;
        }
        setConditionQuantity(recurse(node.node.condition));
    }, [node.node.condition]);

    useEffect(() => {
        editor.openCode(node.node.code.uuid);
    }, [node.node.code.uuid]);
    
    return (
        <div className="flex flex-col gap-4 p-4 h-full w-full">
            { /* Title for trigger */}
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <span className="text-2xl font-semibold">
                        {state.currentNode.nodeName}
                    </span>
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

            {/* Condition */}
            <Accordion type="multiple" defaultValue={["condition", "truthTable"]}>
                <AccordionItem value="condition">
                    <AccordionTrigger className="font-semibold text-lg">Condition</AccordionTrigger>
                    <AccordionContent>
                        <div className="text-sm text-gray-600 mb-2">
                            The trigger will call if this condition is true
                        </div>
                        <ConditionBlock condition={node.node.condition} nodes={state.nodes} editor={editor} nodeId={node.nodeId} conditionPath={[]} />
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="truthTable">
                    <AccordionTrigger className="font-semibold text-lg">Truth Table</AccordionTrigger>
                    <AccordionContent>
                        <TruthTable condition={node.node.condition} nodes={state.nodes} />
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>
    );
}