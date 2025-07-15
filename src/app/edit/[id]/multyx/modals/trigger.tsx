"use client";

import { EditorState, EditorStateAPI } from "../editor";
import { Button } from "~/app/components/ui/button";
import { ArrowRight, Trash2, Check, ChevronDown } from "lucide-react";
import { WorkspaceNode } from "~/server/db/schema";
import { useEffect, useState } from "react";
import { Badge } from "~/app/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { ScrollArea } from "~/app/components/ui/scroll-area";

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

    const getAvailableStates = (uuid: string) => {
        if(uuid === "client" || uuid === "multyx") {
            return ["join", "leave", "update"];
        }
        const node = nodes[uuid];
        if(node?.nodeType === "interactive") {
            return (node.node as any).states || [];
        }
        if(node?.nodeType === "function" || node?.nodeType === "trigger") {
            return ["before call", "after call"];
        }
        return [];
    }

    const SingleCondition = ({ condition, nodeUuid, path }: { condition: Condition, nodeUuid: string, path: string[] }) => {
        const [nodeNameOpen, setNodeNameOpen] = useState(false);
        const [stateOpen, setStateOpen] = useState(false);
        
        const availableStates = getAvailableStates(nodeUuid);
        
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
            const availableStates = getAvailableStates(selectedUuid);
            const defaultState = availableStates[0] || "join";
            
            editor.updateTriggerCondition(nodeId, path, selectedUuid, defaultState);
            setNodeNameOpen(false);
            // Automatically open state selector after node selection
            setTimeout(() => setStateOpen(true), 100);
        }

        const handleStateSelect = (selectedState: string, path: string[]) => {
            editor.updateTriggerCondition(nodeId, path, condition.uuid, selectedState);
            setStateOpen(false);
        }

        return (
            <div
                className={`border rounded-sm p-2 transition-colors cursor-pointer ${
                condition.positive
                    ? "border-green-500 bg-green-500/30 hover:bg-green-500/60"
                    : "border-red-500 bg-red-500/30 hover:bg-red-500/60"
            }`}>
                <div className="font-medium flex flex-row items-center gap-2 justify-between">
                    <Popover open={nodeNameOpen} onOpenChange={setNodeNameOpen}>
                        <PopoverTrigger asChild className="flex-1">
                            <Badge 
                                variant="outline" 
                                className="font-header text-sm text-black dark:text-white cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-between gap-1"
                            >
                                {NodeName(nodeUuid)}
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
                                            onClick={() => handleNodeSelect(node.uuid, path)}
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
                        <PopoverTrigger asChild className="flex-1">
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
                                {availableStates.map((stateName: string) => (
                                    <div
                                        key={stateName}
                                        className={`flex items-center justify-between p-2 rounded-sm cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 ${
                                            stateName === condition.state ? "bg-blue-50 dark:bg-blue-900/20" : ""
                                        }`}
                                        onClick={() => handleStateSelect(stateName, path)}
                                    >
                                        <span className="text-sm">{stateName}</span>
                                        {stateName === condition.state && <Check className="w-4 h-4 text-blue-600" />}
                                    </div>
                                ))}
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>
            </div>
        );
    };

    return (
        <div className="w-full p-2 rounded-sm bg-m-primary-ultrashallow/20">
            <SingleCondition condition={condition} nodeUuid={condition.uuid} path={conditionPath} />
            {condition.and && (<>
                <div className="w-full flex flex-row items-center justify-center"><span className="my-2 text-lg text-center w-full font-header">and</span></div>
                {condition.and.and || condition.and.or
                    ? <ConditionBlock condition={condition.and} nodes={nodes} editor={editor} nodeId={nodeId} conditionPath={[...conditionPath, "and"]} />
                    : <SingleCondition condition={condition.and} nodeUuid={condition.and.uuid} path={[...conditionPath, "and"]} />
                }
            </>)}
            {condition.or && (<>
                <div className="w-full flex flex-row items-center justify-center"><span className="my-2 text-lg text-center w-full font-header">or</span></div>
                {condition.or.and || condition.or.or
                    ? <ConditionBlock condition={condition.or} nodes={nodes} editor={editor} nodeId={nodeId} conditionPath={[...conditionPath, "or"]} />
                    : <SingleCondition condition={condition.or} nodeUuid={condition.or.uuid} path={[...conditionPath, "or"]} />
                }
            </>)}
        </div>
    )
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
        editor.openCode(node.node.code);
    }, [node.node.code]);
    
    return (
        <div className="flex flex-col gap-4 p-4 h-full">
            { /* Title for trigger */}
            <div className="flex flex-row gap-2 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <span className="text-2xl font-semibold">
                        {state.currentNode.nodeName}
                    </span>
                    <span className="text-gray-500 font-medium">Trigger</span>
                </h1>
                <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => editor.delete(state.currentNode!.nodeId)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
            </div>

            {/* Condition */}
            <div className="flex flex-col gap-2">
                <div className="flex flex-row gap-2 items-center">
                    <span className="text-lg">Condition</span>
                    <span className="text-gray-500 font-medium">{conditionQuantity} condition{conditionQuantity == 1 ? "" : "s"}</span>
                </div>

                <div>
                    <ConditionBlock condition={node.node.condition} nodes={state.nodes} editor={editor} nodeId={node.nodeId} conditionPath={[]} />
                </div>
            </div>
        </div>

    );
}