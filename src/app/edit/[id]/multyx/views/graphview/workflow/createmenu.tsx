"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useEditor } from "../../../reducer/provider";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/app/components/ui/dialog";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Label } from "~/app/components/ui/label";
import { Switch } from "~/app/components/ui/switch";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "~/app/components/ui/command";
import { TypeToBorderColor, TypeToBgColor, TypeToTextColor, isBasisNode } from "../../../utils";
import type { WorkflowNodeType, BasisNodeType, WorkflowNodeConfig, ActionNodeConfig } from "../../../reducer/types";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { 
    NODE_INFO, 
    ACTION_LABELS, 
    ACTIONS_BY_TYPE, 
    WORKFLOW_NODE_TYPES_FOR_CREATE,
    getBasisNodeInfo
} from "../../../nodes/nodeInfo";

interface CreateMenuProps {
    sourceNodeId: string;
    targetNodeId: string | null;
    onClose: () => void;
    initiatorId: string;
    open: boolean;
}

type NodeSelection = 
    | { type: "workflow"; nodeType: WorkflowNodeType }
    | { type: "basis"; basisType: BasisNodeType; basisNodeId: string };

export function CreateMenu({ sourceNodeId, targetNodeId, onClose, initiatorId, open }: CreateMenuProps) {
    const { state, editor } = useEditor();
    const [step, setStep] = useState(1);
    const [selection, setSelection] = useState<NodeSelection | null>(null);
    const [workflowSearch, setWorkflowSearch] = useState("");
    const [basisSearch, setBasisSearch] = useState("");
    
    // Step 2 config
    const [selectedFunction, setSelectedFunction] = useState("");
    const [selectedDisplay, setSelectedDisplay] = useState("");
    const [expression, setExpression] = useState("");
    const [iterableExpression, setIterableExpression] = useState("");
    const [selectedActionType, setSelectedActionType] = useState("");
    const [selectedBasisNode, setSelectedBasisNode] = useState("");
    const [selectedRaceFunction, setSelectedRaceFunction] = useState("");
    const [createNewDisplay, setCreateNewDisplay] = useState(false);
    const [createNewFunction, setCreateNewFunction] = useState(false);
    const [newDisplayName, setNewDisplayName] = useState("");
    const [newFunctionName, setNewFunctionName] = useState("");
    
    // Step 3 config
    const [contextEnabled, setContextEnabled] = useState(true);
    const [contextName, setContextName] = useState("");
    const [contextType, setContextType] = useState("");

    const basisNodes = Object.values(state.nodes).filter(n => isBasisNode(n.nodeType));
    const functionNodes = basisNodes.filter(n => n.nodeType === "function");
    const displayNodes = basisNodes.filter(n => n.nodeType === "display");

    const filteredWorkflowNodes = WORKFLOW_NODE_TYPES_FOR_CREATE.filter(nodeType => {
        const nodeInfo = NODE_INFO[nodeType];
        return nodeInfo.label.toLowerCase().includes(workflowSearch.toLowerCase()) ||
            nodeInfo.shortDescription.toLowerCase().includes(workflowSearch.toLowerCase()) ||
            nodeInfo.longDescription.toLowerCase().includes(workflowSearch.toLowerCase());
    });

    const filteredBasisNodes = basisNodes.filter(node =>
        node.nodeName.toLowerCase().includes(basisSearch.toLowerCase()) ||
        node.nodeType.toLowerCase().includes(basisSearch.toLowerCase())
    );

    const handleReset = () => {
        setStep(1);
        setSelection(null);
        setWorkflowSearch("");
        setBasisSearch("");
        setSelectedFunction("");
        setSelectedDisplay("");
        setExpression("");
        setIterableExpression("");
        setSelectedActionType("");
        setSelectedBasisNode("");
        setSelectedRaceFunction("");
        setCreateNewDisplay(false);
        setCreateNewFunction(false);
        setNewDisplayName("");
        setNewFunctionName("");
        setContextEnabled(true);
        setContextName("");
        setContextType("");
    };

    const handleClose = () => {
        handleReset();
        onClose();
    };

    const handleBack = () => {
        if (step > 1) {
            setStep(step - 1);
        }
    };

    const handleWorkflowNodeSelect = (nodeType: WorkflowNodeType) => {
        setSelection({ type: "workflow", nodeType });
        
        // Set default context values based on node type
        if (nodeType === "call") {
            setContextEnabled(true);
            setContextName("Return");
            setContextType("any");
        } else if (nodeType === "race") {
            setContextEnabled(true);
            setContextName("Time");
            setContextType("number");
        } else if (nodeType === "loop") {
            setContextEnabled(true);
            setContextName("element");
            setContextType("any");
        } else if (nodeType === "script") {
            setContextEnabled(true);
            setContextName("Result");
            setContextType("any");
        }
        
        setStep(2);
    };

    const handleBasisNodeSelect = (basisType: BasisNodeType, basisNodeId: string) => {
        setSelection({ type: "basis", basisType, basisNodeId });
        setSelectedBasisNode(basisNodeId);
        setStep(2);
    };

    const needsConfigStep = () => {
        if (!selection) return false;
        if (selection.type === "workflow") {
            const nodeType = selection.nodeType;
            return nodeType === "call" || nodeType === "loop" || nodeType === "if" || nodeType === "director";
        }
        return true; // Basis nodes always need action selection
    };

    const needsContextStep = () => {
        if (!selection) return false;
        if (selection.type === "workflow") {
            const nodeType = selection.nodeType;
            // Skip context for: director, if, trigger, receiver
            // trigger and receiver are not in this list since they're created differently
            return !["director", "if", "switch", "race", "random"].includes(nodeType);
        }
        // Action nodes can have context
        return true;
    };

    const canProceedFromStep2 = () => {
        if (!selection) return false;
        if (selection.type === "workflow") {
            const nodeType = selection.nodeType;
            if (nodeType === "call") {
                if (createNewFunction) return newFunctionName.trim() !== "";
                return selectedFunction !== "";
            }
            if (nodeType === "director") {
                if (createNewDisplay) return newDisplayName.trim() !== "";
                return selectedDisplay !== "";
            }
            if (nodeType === "loop") return iterableExpression !== "";
            if (nodeType === "if") return expression !== "";
            if (nodeType === "race") {
                if (createNewFunction) return newFunctionName.trim() !== "";
                return selectedRaceFunction !== ""; // Race needs at least one function
            }
            if (nodeType === "switch") return true; // Switch can have empty expression
            return true;
        } else {
            // Basis node - need action type and basis node selected
            return selectedActionType !== "" && selectedBasisNode !== "";
        }
    };

    const handleNext = () => {
        if (step === 2 && needsContextStep()) {
            setStep(3);
        } else {
            handleCreate();
        }
    };

    const handleCreate = async () => {
        if (!selection) return;

        if (selection.type === "workflow") {
            const nodeType = selection.nodeType;
            const config: WorkflowNodeConfig = {};

            if (nodeType === "call") {
                let functionUuid = selectedFunction;
                if (createNewFunction && newFunctionName.trim() !== "") {
                    // Create the function first
                    editor.createBasisNode("function", newFunctionName.trim());
                    // Wait a bit for the node to be created and get its UUID
                    await new Promise(resolve => setTimeout(resolve, 100));
                    const newFunction = Object.values(state.nodes).find(n => n.nodeType === "function" && n.nodeName === newFunctionName.trim());
                    if (newFunction) {
                        functionUuid = newFunction.nodeId;
                    }
                }
                config.functionUuid = functionUuid;
                if (contextEnabled && contextName && contextType) {
                    config.context = { name: contextName, type: contextType };
                } else if (!contextEnabled) {
                    config.context = null;
                }
            } else if (nodeType === "loop") {
                config.iterableExpression = iterableExpression;
                if (contextName && contextType) {
                    config.context = { name: contextName, type: contextType };
                }
            } else if (nodeType === "if") {
                config.expression = expression;
            } else if (nodeType === "switch") {
                config.expression = expression;
            } else if (nodeType === "director") {
                let displayId = selectedDisplay;
                if (createNewDisplay && newDisplayName.trim() !== "") {
                    // Create the display first
                    editor.createBasisNode("display", newDisplayName.trim());
                    // Wait a bit for the node to be created and get its UUID
                    await new Promise(resolve => setTimeout(resolve, 100));
                    const newDisplay = Object.values(state.nodes).find(n => n.nodeType === "display" && n.nodeName === newDisplayName.trim());
                    if (newDisplay) {
                        displayId = newDisplay.nodeId;
                    }
                }
                config.displayId = displayId;
            } else if (nodeType === "script") {
                if (contextEnabled && contextName && contextType) {
                    config.context = { name: contextName, type: contextType };
                } else if (!contextEnabled) {
                    config.context = null;
                }
            } else if (nodeType === "race") {
                if (contextName && contextType) {
                    config.context = { name: contextName, type: contextType };
                }
                let raceFunctionUuid = selectedRaceFunction;
                if (createNewFunction && newFunctionName.trim() !== "") {
                    // Create the function first
                    editor.createBasisNode("function", newFunctionName.trim());
                    // Wait a bit for the node to be created and get its UUID
                    await new Promise(resolve => setTimeout(resolve, 100));
                    const newFunction = Object.values(state.nodes).find(n => n.nodeType === "function" && n.nodeName === newFunctionName.trim());
                    if (newFunction) {
                        raceFunctionUuid = newFunction.nodeId;
                    }
                }
                // Store the initial function for race case creation
                config.initialRaceFunction = raceFunctionUuid;
            }

            // Handle insertion logic
            if (targetNodeId) {
                if (nodeType === "switch" || nodeType === "race") {
                    // For switch/race nodes, orphan the target node (don't connect it)
                    editor.createWorkflowNode(nodeType, undefined, initiatorId, sourceNodeId, undefined, config);
                } else if (nodeType === "random") {
                    // For random nodes, create with one action connected to target
                    editor.createWorkflowNode(nodeType, targetNodeId, initiatorId, sourceNodeId, undefined, config);
                } else {
                    // For other nodes, insert between source and target
                    editor.createWorkflowNode(nodeType, undefined, initiatorId, undefined, { 
                        sourceId: sourceNodeId, 
                        targetId: targetNodeId 
                    }, config);
                }
            } else {
                editor.createWorkflowNode(nodeType, undefined, initiatorId, sourceNodeId, undefined, config);
            }
        } else {
            // Basis node - create action
            const actionConfig: ActionNodeConfig = {};
            if (contextEnabled && contextName && contextType) {
                actionConfig.context = { name: contextName, type: contextType };
            } else if (!contextEnabled) {
                actionConfig.context = null;
            }

            // Special handling for function and display
            if (selection.basisType === "function" && selectedActionType === "Call") {
                const config: WorkflowNodeConfig = {
                    functionUuid: selectedBasisNode
                };
                if (contextEnabled && contextName && contextType) {
                    config.context = { name: contextName, type: contextType };
                } else if (!contextEnabled) {
                    config.context = null;
                }
                editor.createWorkflowNode("call", undefined, initiatorId, sourceNodeId, undefined, config);
            } else if (selection.basisType === "display" && selectedActionType === "Director") {
                editor.createWorkflowNode("director", undefined, initiatorId, sourceNodeId, undefined, {
                    displayId: selectedBasisNode
                });
            } else {
                editor.createActionNode(selection.basisType as "function" | "team" | "display" | "signal", selectedBasisNode, selectedActionType, initiatorId, actionConfig);
            }
        }

        handleClose();
    };

    const getNodeDescription = () => {
        if (!selection) return "";
        if (selection.type === "workflow") {
            return NODE_INFO[selection.nodeType]?.shortDescription || "";
        } else {
            const nodeInfo = getBasisNodeInfo(selection.basisType);
            if (selection.basisType === "function") return "Call a function";
            if (selection.basisType === "display") return "Set the display";
            return nodeInfo.shortDescription;
        }
    };

    const getNodeLabel = () => {
        if (!selection) return "";
        if (selection.type === "workflow") {
            return NODE_INFO[selection.nodeType]?.label || "";
        } else {
            return getBasisNodeInfo(selection.basisType).label;
        }
    };

    const hasGuaranteedContext = () => {
        if (!selection || selection.type !== "workflow") return false;
        return ["race", "loop"].includes(selection.nodeType);
    };

    return (
        <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
            <DialogContent className="max-w-2xl bg-white dark:bg-m-primary-blueshift border-gray-200 dark:border-gray-800">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        {step > 1 && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={handleBack}
                                className="h-8 w-8 hover:bg-gray-100 dark:hover:bg-gray-800"
                            >
                                <ArrowLeft className="h-4 w-4 text-gray-700 dark:text-gray-300" />
                            </Button>
                        )}
                        <DialogTitle className="text-gray-900 dark:text-gray-100">
                            {step === 1 && "Create Node"}
                            {step === 2 && `Configure ${getNodeLabel()}`}
                            {step === 3 && "Context Block"}
                        </DialogTitle>
                    </div>
                </DialogHeader>

                {/* Step 1: Node Type Selection */}
                {step === 1 && (
                    <div className="space-y-6 flex flex-col gap-3">
                        {/* Workflow Nodes Section */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Workflow Nodes</h3>
                                <Input
                                    placeholder="Search..."
                                    value={workflowSearch}
                                    onChange={(e) => setWorkflowSearch(e.target.value)}
                                    className="w-48 h-8 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400"
                                />
                            </div>
                            <div>
                                <Command className="border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
                                    <CommandList>
                                        <CommandEmpty className="text-gray-500 dark:text-gray-400">No workflow nodes found.</CommandEmpty>
                                        <CommandGroup>
                                            {filteredWorkflowNodes.map((nodeType) => {
                                                const nodeInfo = NODE_INFO[nodeType];
                                                const Icon = nodeInfo.icon;
                                                return (
                                                    <CommandItem
                                                        key={nodeType}
                                                        onSelect={() => handleWorkflowNodeSelect(nodeType)}
                                                        onMouseLeave={() => setSelection(null)}
                                                        className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                                                    >
                                                        <Icon className="h-4 w-4 text-gray-700 dark:text-gray-300" />
                                                        <div className="flex-1">
                                                            <div className="font-medium text-gray-900 dark:text-gray-100">{nodeInfo.label}</div>
                                                            <div className="text-xs text-gray-600 dark:text-gray-400">{nodeInfo.shortDescription}</div>
                                                        </div>
                                                    </CommandItem>
                                                );
                                            })}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </div>
                        </div>

                        {/* Basis Nodes Section */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Basis Nodes</h3>
                                <Input
                                    placeholder="Search..."
                                    value={basisSearch}
                                    onChange={(e) => setBasisSearch(e.target.value)}
                                    className="w-48 h-8 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400"
                                />
                            </div>
                            <ScrollArea className="w-full rounded-lg dark:bg-slate-900 border border-gray-200 dark:border-gray-700">
                                <div className="grid grid-cols-3 gap-4 py-4 px-4">
                                    {filteredBasisNodes.map((node) => {
                                        const basisType = node.nodeType as BasisNodeType;
                                        const nodeInfo = getBasisNodeInfo(basisType);
                                        const Icon = nodeInfo.icon;
                                        return (
                                            <button
                                                key={node.nodeId}
                                                onClick={() => handleBasisNodeSelect(basisType, node.nodeId)}
                                                className={`flex-shrink-0 w-48 p-4 rounded-lg border-2 hover:shadow-md transition-shadow bg-white dark:bg-gray-800 ${nodeInfo.borderColor} ${nodeInfo.bgColor}`}
                                            >
                                                <div className="flex items-center gap-2 mb-2">
                                                    {Icon && <Icon className="h-4 w-4 text-gray-700 dark:text-gray-300" />}
                                                    <div className={`text-xs font-medium ${nodeInfo.textColor}`}>
                                                        {nodeInfo.label}
                                                    </div>
                                                </div>
                                                <div className="text-sm font-medium truncate text-gray-900 dark:text-gray-100">{node.nodeName}</div>
                                            </button>
                                        );
                                    })}
                                </div>
                                <ScrollBar orientation="vertical" />
                            </ScrollArea>
                        </div>
                    </div>
                )}

                {/* Step 2: Node Configuration */}
                {step === 2 && selection && (
                    <div className="space-y-4">
                        <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                            <div className="font-medium text-gray-900 dark:text-gray-100">{getNodeLabel()}</div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">{getNodeDescription()}</div>
                        </div>

                        {selection.type === "workflow" && (
                            <>
                                {selection.nodeType === "call" && (
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                            <Label className="text-gray-900 dark:text-gray-100">Function</Label>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setCreateNewFunction(!createNewFunction);
                                                    setCreateNewDisplay(false);
                                                    if (!createNewFunction) {
                                                        setSelectedFunction("");
                                                    }
                                                }}
                                                className={`text-xs px-2 py-1 rounded border transition-colors ${
                                                    createNewFunction
                                                        ? "bg-m-primary text-white border-m-primary"
                                                        : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100"
                                                }`}
                                            >
                                                Create New
                                            </button>
                                        </div>
                                        {createNewFunction ? (
                                            <Input
                                                value={newFunctionName}
                                                onChange={(e) => setNewFunctionName(e.target.value)}
                                                placeholder="Function name..."
                                                className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100"
                                            />
                                        ) : (
                                            <select
                                                value={selectedFunction}
                                                onChange={(e) => setSelectedFunction(e.target.value)}
                                                className="flex h-9 w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-m-primary dark:focus-visible:ring-m-primary"
                                            >
                                                <option value="" className="bg-white dark:bg-gray-800">Select a function...</option>
                                                {functionNodes.map(node => (
                                                    <option key={node.nodeId} value={node.nodeId} className="bg-white dark:bg-gray-800">
                                                        {node.nodeName}
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                    </div>
                                )}

                                {selection.nodeType === "loop" && (
                                    <div className="space-y-2">
                                        <Label className="text-gray-900 dark:text-gray-100">Iterable Expression</Label>
                                        <div className="border border-gray-300 dark:border-gray-700 rounded-md overflow-hidden">
                                            <SingleLineCodeEditor
                                                value={iterableExpression}
                                                onChange={setIterableExpression}
                                                language="ts"
                                                allowedNodeIds={Object.keys(state.nodes)}
                                                nodesMap={state.nodes}
                                            />
                                        </div>
                                    </div>
                                )}

                                {selection.nodeType === "if" && (
                                    <div className="space-y-2">
                                        <Label className="text-gray-900 dark:text-gray-100">Condition Expression</Label>
                                        <div className="border border-gray-300 dark:border-gray-700 rounded-md overflow-hidden">
                                            <SingleLineCodeEditor
                                                value={expression}
                                                onChange={setExpression}
                                                language="ts"
                                                allowedNodeIds={Object.keys(state.nodes)}
                                                nodesMap={state.nodes}
                                            />
                                        </div>
                                    </div>
                                )}

                                {selection.nodeType === "director" && (
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                            <Label className="text-gray-900 dark:text-gray-100">Display</Label>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setCreateNewDisplay(!createNewDisplay);
                                                    setCreateNewFunction(false);
                                                    if (!createNewDisplay) {
                                                        setSelectedDisplay("");
                                                    }
                                                }}
                                                className={`text-xs px-2 py-1 rounded border transition-colors ${
                                                    createNewDisplay
                                                        ? "bg-m-primary text-white border-m-primary"
                                                        : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100"
                                                }`}
                                            >
                                                Create New
                                            </button>
                                        </div>
                                        {createNewDisplay ? (
                                            <Input
                                                value={newDisplayName}
                                                onChange={(e) => setNewDisplayName(e.target.value)}
                                                placeholder="Display name..."
                                                className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100"
                                            />
                                        ) : (
                                            <select
                                                value={selectedDisplay}
                                                onChange={(e) => setSelectedDisplay(e.target.value)}
                                                className="flex h-9 w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-m-primary dark:focus-visible:ring-m-primary"
                                            >
                                                <option value="" className="bg-white dark:bg-gray-800">Select a display...</option>
                                                {displayNodes.map(node => (
                                                    <option key={node.nodeId} value={node.nodeId} className="bg-white dark:bg-gray-800">
                                                        {node.nodeName}
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                    </div>
                                )}

                                {selection.nodeType === "switch" && (
                                    <div className="space-y-2">
                                        <Label className="text-gray-900 dark:text-gray-100">Switch Expression</Label>
                                        <div className="border border-gray-300 dark:border-gray-700 rounded-md overflow-hidden">
                                            <SingleLineCodeEditor
                                                value={expression}
                                                onChange={setExpression}
                                                language="ts"
                                                allowedNodeIds={Object.keys(state.nodes)}
                                                nodesMap={state.nodes}
                                            />
                                        </div>
                                    </div>
                                )}

                                {selection.nodeType === "race" && (
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                            <Label className="text-gray-900 dark:text-gray-100">Initial Function</Label>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setCreateNewFunction(!createNewFunction);
                                                    setCreateNewDisplay(false);
                                                    if (!createNewFunction) {
                                                        setSelectedRaceFunction("");
                                                    }
                                                }}
                                                className={`text-xs px-2 py-1 rounded border transition-colors ${
                                                    createNewFunction
                                                        ? "bg-m-primary text-white border-m-primary"
                                                        : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100"
                                                }`}
                                            >
                                                Create New
                                            </button>
                                        </div>
                                        {createNewFunction ? (
                                            <Input
                                                value={newFunctionName}
                                                onChange={(e) => setNewFunctionName(e.target.value)}
                                                placeholder="Function name..."
                                                className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100"
                                            />
                                        ) : (
                                            <select
                                                value={selectedRaceFunction}
                                                onChange={(e) => setSelectedRaceFunction(e.target.value)}
                                                className="flex h-9 w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-m-primary dark:focus-visible:ring-m-primary"
                                            >
                                                <option value="" className="bg-white dark:bg-gray-800">Select a function...</option>
                                                {functionNodes.map(node => (
                                                    <option key={node.nodeId} value={node.nodeId} className="bg-white dark:bg-gray-800">
                                                        {node.nodeName}
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                            Race nodes require at least one function to race
                                        </div>
                                    </div>
                                )}
                                
                                {["random", "script"].includes(selection.nodeType) && (
                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                        No additional configuration needed. Click Next to continue.
                                    </div>
                                )}
                            </>
                        )}

                        {selection.type === "basis" && (
                            <>
                                <div className="space-y-2">
                                    <Label className="text-gray-900 dark:text-gray-100">Basis Node</Label>
                                    <select
                                        value={selectedBasisNode}
                                        onChange={(e) => setSelectedBasisNode(e.target.value)}
                                        className="flex h-9 w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-m-primary dark:focus-visible:ring-m-primary"
                                    >
                                        <option value="" className="bg-white dark:bg-gray-800">Select a node...</option>
                                        {basisNodes
                                            .filter(n => n.nodeType === selection.basisType)
                                            .map(node => (
                                                <option key={node.nodeId} value={node.nodeId} className="bg-white dark:bg-gray-800">
                                                    {node.nodeName}
                                                </option>
                                            ))}
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-gray-900 dark:text-gray-100">Action Type</Label>
                                    {selection.basisType === "function" && (
                                        <button
                                            onClick={() => setSelectedActionType("Call")}
                                            className={`w-full p-3 text-left rounded-lg border-2 transition-colors ${
                                                selectedActionType === "Call"
                                                    ? "border-m-primary bg-m-primary/10 dark:bg-m-primary/20"
                                                    : "border-gray-300 dark:border-gray-700 hover:border-m-primary/50 dark:hover:border-m-primary/50 bg-white dark:bg-gray-800"
                                            }`}
                                        >
                                            <div className="font-medium text-gray-900 dark:text-gray-100">Call</div>
                                            <div className="text-xs text-gray-600 dark:text-gray-400">Call this function</div>
                                        </button>
                                    )}
                                    {selection.basisType === "display" && (
                                        <button
                                            onClick={() => setSelectedActionType("Director")}
                                            className={`w-full p-3 text-left rounded-lg border-2 transition-colors ${
                                                selectedActionType === "Director"
                                                    ? "border-m-primary bg-m-primary/10 dark:bg-m-primary/20"
                                                    : "border-gray-300 dark:border-gray-700 hover:border-m-primary/50 dark:hover:border-m-primary/50 bg-white dark:bg-gray-800"
                                            }`}
                                        >
                                            <div className="font-medium text-gray-900 dark:text-gray-100">Director</div>
                                            <div className="text-xs text-gray-600 dark:text-gray-400">Set this display</div>
                                        </button>
                                    )}
                                    {ACTIONS_BY_TYPE[selection.basisType]?.map(action => (
                                        <button
                                            key={action}
                                            onClick={() => setSelectedActionType(action)}
                                            className={`w-full p-3 text-left rounded-lg border-2 transition-colors ${
                                                selectedActionType === action
                                                    ? "border-m-primary bg-m-primary/10 dark:bg-m-primary/20"
                                                    : "border-gray-300 dark:border-gray-700 hover:border-m-primary/50 dark:hover:border-m-primary/50 bg-white dark:bg-gray-800"
                                            }`}
                                        >
                                            <div className="font-medium text-gray-900 dark:text-gray-100">{ACTION_LABELS[action] || action}</div>
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}

                        <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
                            {!needsContextStep() ? (
                                <Button onClick={handleCreate} disabled={!canProceedFromStep2()} className="bg-m-primary hover:bg-m-primary/90 text-white">
                                    Create Node
                                </Button>
                            ) : (
                                <Button onClick={handleNext} disabled={!canProceedFromStep2()} variant="secondary" className="bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-600">
                                    Next
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                {/* Step 3: Context Block Configuration */}
                {step === 3 && selection && (
                    <div className="space-y-4">
                        <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                            <div className="font-medium text-gray-900 dark:text-gray-100">{getNodeLabel()}</div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">{getNodeDescription()}</div>
                        </div>

                        {!hasGuaranteedContext() && (
                            <div className="flex items-center justify-between p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
                                <div>
                                    <div className="font-medium text-gray-900 dark:text-gray-100">Enable Context Block</div>
                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                        Add a context variable to store the result
                                    </div>
                                </div>
                                <Switch
                                    checked={contextEnabled}
                                    onCheckedChange={setContextEnabled}
                                />
                            </div>
                        )}

                        {(contextEnabled || hasGuaranteedContext()) && (
                            <>
                                <div className="space-y-2">
                                    <Label className="text-gray-900 dark:text-gray-100">Context Name</Label>
                                    <Input
                                        value={contextName}
                                        onChange={(e) => setContextName(e.target.value)}
                                        placeholder="e.g., result"
                                        disabled={hasGuaranteedContext() && selection.type === "workflow" && selection.nodeType === "race"}
                                        className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-gray-900 dark:text-gray-100">Context Type</Label>
                                    <Input
                                        value={contextType}
                                        onChange={(e) => setContextType(e.target.value)}
                                        placeholder="e.g., string, number, any"
                                        disabled={hasGuaranteedContext() && selection.type === "workflow" && selection.nodeType === "race"}
                                        className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400"
                                    />
                                </div>
                            </>
                        )}

                        <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
                            <Button 
                                onClick={handleCreate}
                                disabled={contextEnabled && (!contextName || !contextType)}
                                className="bg-m-primary hover:bg-m-primary/90 text-white"
                            >
                                Create Node
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}