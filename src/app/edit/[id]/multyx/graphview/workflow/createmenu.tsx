"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useEditor } from "../../reducer/provider";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/app/components/ui/dialog";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Label } from "~/app/components/ui/label";
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from "~/app/components/ui/command";
import { isBasisNodeType, isNodeType } from "../../utils";
import type { WorkflowNodeType, BasisNodeType, WorkflowNodeConfig } from "../../reducer/types";
import { 
    NODE_INFO, 
    ACTION_LABELS, 
    ACTIONS_BY_TYPE, 
    WORKFLOW_NODE_TYPES_FOR_CREATE,
    getNodeInfo
} from "../../nodes/nodeInfo";

interface CreateMenuProps {
    sourceNodeId: string;
    targetNodeId: string | null;
    targetField?: "then" | "body";
    onClose: () => void;
    open: boolean;
}

type NodeSelection = 
    | { type: "workflow"; nodeType: WorkflowNodeType }
    | { type: "basis"; basisType: BasisNodeType; basisNodeId: string };

export function CreateMenu({ sourceNodeId, targetNodeId, targetField = "then", onClose, open }: CreateMenuProps) {
    const { state, editor } = useEditor();
    const [step, setStep] = useState(1);
    const [selection, setSelection] = useState<NodeSelection | null>(null);
    const [workflowSearch, setWorkflowSearch] = useState("");
    const [basisSearch, setBasisSearch] = useState("");

    // Step 2 config
    const [selectedActionType, setSelectedActionType] = useState("");
    const [selectedBasisNode, setSelectedBasisNode] = useState("");

    const basisNodes = Object.values(state.nodes).filter(n => isBasisNodeType(n.nodeType));

    const filteredWorkflowNodes = WORKFLOW_NODE_TYPES_FOR_CREATE.filter(nodeType => {
        const nodeInfo = NODE_INFO[nodeType];
        if (!nodeInfo) return false;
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
        setSelectedActionType("");
        setSelectedBasisNode("");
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
        
        // For simple workflow nodes (loop, if, script, action), create immediately
        if (["loop", "if", "script"].includes(nodeType)) {
            void handleCreateWorkflowNode(nodeType);
            return;
        }
        
        // Action nodes need configuration
        if (nodeType === "action") {
            setStep(2);
        }
    };

    const handleBasisNodeSelect = (basisType: BasisNodeType, basisNodeId: string) => {
        setSelection({ type: "basis", basisType, basisNodeId });
        setSelectedBasisNode(basisNodeId);
        setStep(2);
    };

    const handleCreateWorkflowNode = (nodeType: WorkflowNodeType) => {
        const config: WorkflowNodeConfig = {};

        // Handle insertion logic
        if (targetNodeId) {
            // Insert between source and target
            editor.createWorkflowNode(nodeType, undefined, undefined, { 
                sourceId: sourceNodeId, 
                targetId: targetNodeId 
            }, config, undefined, targetField);
        } else {
            editor.createWorkflowNode(nodeType, undefined, sourceNodeId, undefined, config, undefined, targetField);
        }

        handleClose();
    };

    const canProceedFromStep2 = () => {
        if (!selection) return false;
        if (selection.type === "workflow" && selection.nodeType === "action") {
            // Action nodes need action type and basis node selected
            return selectedActionType !== "" && selectedBasisNode !== "";
        }
        if (selection.type === "basis") {
            // Basis node action - need action type selected
            return selectedActionType !== "";
        }
        return true;
    };

    const handleCreate = () => {
        if (!selection) return;

        if (selection.type === "workflow" && selection.nodeType === "action") {
            // Create an action node
            const basisNode = state.nodes[selectedBasisNode];
            if (!basisNode) return;
            
            const basisType = basisNode.nodeType as "team" | "object" | "client";
            editor.createActionNode(basisType, selectedBasisNode, selectedActionType, undefined, sourceNodeId);
        } else if (selection.type === "basis") {
            // Create an action node for the selected basis node
            const basisType = selection.basisType as "team" | "object" | "client";
            editor.createActionNode(basisType, selectedBasisNode || selection.basisNodeId, selectedActionType, undefined, sourceNodeId);
        }

        handleClose();
    };

    const getNodeDescription = () => {
        if (!selection) return "";
        if (selection.type === "workflow") {
            return NODE_INFO[selection.nodeType]?.shortDescription || "";
        } else {
            const nodeInfo = getNodeInfo(selection.basisType);
            return nodeInfo.shortDescription;
        }
    };

    const getNodeLabel = () => {
        if (!selection) return "";
        if (selection.type === "workflow") {
            return NODE_INFO[selection.nodeType]?.label || "";
        } else {
            return getNodeInfo(selection.basisType).label;
        }
    };

    return (
        <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
            <DialogContent id="create-menu" className="max-w-2xl bg-white dark:bg-m-primary-blueshift border-gray-200 dark:border-gray-800">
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
                                                if (!nodeInfo) return null;
                                                const Icon = nodeInfo.icon;
                                                return (
                                                    <CommandItem
                                                        key={nodeType}
                                                        onSelect={() => handleWorkflowNodeSelect(nodeType)}
                                                        onMouseLeave={() => setSelection(null)}
                                                        className="cursor-pointer data-[selected=true]:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700"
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

                        {/* Basis Nodes Section - For creating action nodes */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Actions on Basis Nodes</h3>
                                <Input
                                    placeholder="Search..."
                                    value={basisSearch}
                                    onChange={(e) => setBasisSearch(e.target.value)}
                                    className="w-48 h-8 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400"
                                />
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                {filteredBasisNodes.map((node) => {
                                    const basisType = node.nodeType as BasisNodeType;
                                    const nodeInfo = getNodeInfo(basisType);
                                    const Icon = nodeInfo.icon;
                                    return (
                                        <button
                                            key={node.nodeId}
                                            onClick={() => handleBasisNodeSelect(basisType, node.nodeId)}
                                            className={`flex-shrink-0 p-4 rounded-lg border-2 hover:shadow-md transition-shadow bg-white dark:bg-gray-800 ${nodeInfo.borderColor} ${nodeInfo.bgColor}`}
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
                        </div>
                    </div>
                )}

                {/* Step 2: Action Configuration */}
                {step === 2 && selection && (
                    <div className="space-y-4">
                        <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                            <div className="font-medium text-gray-900 dark:text-gray-100">{getNodeLabel()}</div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">{getNodeDescription()}</div>
                        </div>

                        {/* Action node configuration */}
                        {((selection.type === "workflow" && selection.nodeType === "action") || selection.type === "basis") && (
                            <>
                                <div className="space-y-2">
                                    <Label className="text-gray-900 dark:text-gray-100">Basis Node</Label>
                                    <select
                                        value={selectedBasisNode || (selection.type === "basis" ? selection.basisNodeId : "")}
                                        onChange={(e) => setSelectedBasisNode(e.target.value)}
                                        className="flex h-9 w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-m-primary dark:focus-visible:ring-m-primary"
                                    >
                                        <option value="" className="bg-white dark:bg-gray-800">Select a node...</option>
                                        {basisNodes
                                            .filter(n => selection.type === "basis" ? n.nodeType === selection.basisType : true)
                                            .map(node => (
                                                <option key={node.nodeId} value={node.nodeId} className="bg-white dark:bg-gray-800">
                                                    {node.nodeName} ({node.nodeType})
                                                </option>
                                            ))}
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-gray-900 dark:text-gray-100">Action Type</Label>
                                    {selectedBasisNode && (() => {
                                        const basisNode = state.nodes[selectedBasisNode];
                                        if (!basisNode) return null;
                                        const basisType = basisNode.nodeType as BasisNodeType;
                                        const actions = ACTIONS_BY_TYPE[basisType] ?? [];
                                        return actions.map(action => (
                                            <button
                                                key={action}
                                                onClick={() => setSelectedActionType(action)}
                                                className={`w-full p-3 text-left rounded-lg border-2 transition-colors ${
                                                    selectedActionType === action
                                                        ? "border-m-primary bg-m-primary/10 dark:bg-m-primary/20"
                                                        : "border-gray-300 dark:border-gray-700 hover:border-m-primary/50 dark:hover:border-m-primary/50 bg-white dark:bg-gray-800"
                                                }`}
                                            >
                                                <div className="font-medium text-gray-900 dark:text-gray-100">{ACTION_LABELS[action] ?? action}</div>
                                            </button>
                                        ));
                                    })()}
                                </div>
                            </>
                        )}

                        <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
                            <Button 
                                id="create-menu-create-node-button" 
                                onClick={handleCreate} 
                                disabled={!canProceedFromStep2()} 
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
