"use client";

import type { EditorState, EditorStateAPI } from "../reducer/types";
import { Button } from "~/app/components/ui/button";
import { Trash2, Settings } from "lucide-react";
import { WorkspaceNode } from "~/server/db/schema";
import { useEffect, useState } from "react";
import { Input } from "~/app/components/ui/input";
import { Plus } from "lucide-react";
import NodeNameEditor from "../components/nodenameeditor";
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
import { useEditor } from "../reducer/provider";

// Type highlighting component
const TypeDisplay = ({ type }: { type: string }) => {
    const getTypeColor = (type: string) => {
        if(type === "Client") return "text-yellow-500";
        if(type === "Client[]") return "text-yellow-500";
        if(type === "Interactive") return "text-blue-500";
        if(type === "Trigger") return "text-red-500";
        if(type === "Multyx") return "text-purple-500";
        return "text-m-black dark:text-m-white";
    };

    return (
        <div className="flex flex-row items-center">
            <span className={`font-mono ${getTypeColor(type)}`}>
                {type}
            </span>
        </div>
    );
};

export default function FunctionModal({ node }: { node: WorkspaceNode<"function"> }) {
    const { state, editor } = useEditor();
    
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;

    useEffect(() => {
        editor.openCode(node.node.code.uuid);
    }, [node.node.code.uuid]);
    
    // Local state for editing parameters
    const [parameters, setParameters] = useState(node.node.parameters || []);
    const [newParam, setNewParam] = useState({ name: "", typeString: "" });
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [tempParameters, setTempParameters] = useState<typeof parameters>([]);

    // Update parameters in editor and local state
    const updateParameters = (params: typeof parameters) => {
        setParameters(params);
        editor.updateFunctionParameters(node.nodeId, params);
    };

    // Handlers for dialog
    const handleOpenDialog = () => {
        setTempParameters([...parameters]);
        setIsDialogOpen(true);
    };

    const handleCancel = () => {
        setIsDialogOpen(false);
        setTempParameters([...parameters]);
    };

    const handleUpdate = () => {
        updateParameters(tempParameters);
        setIsDialogOpen(false);
    };

    // Handlers for parameter editing in dialog
    const handleParamChange = (idx: number, key: "name" | "typeString", value: string) => {
        const updated = tempParameters.map((p, i) => i === idx ? { ...p, [key]: value } : p);
        setTempParameters(updated);
    };

    const handleRemove = (idx: number) => {
        const updated = tempParameters.filter((_, i) => i !== idx);
        setTempParameters(updated);
    };

    const handleAdd = () => {
        if (!newParam.name.trim() || !newParam.typeString.trim()) return;
        const updated = [...tempParameters, { ...newParam }];
        setNewParam({ name: "", typeString: "" });
        setTempParameters(updated);
    };
    
    return (
        <div>
            <div className="flex flex-row gap-2 p-4 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <NodeNameEditor 
                        nodeId={state.currentNode.nodeId} 
                        nodeName={state.currentNode.nodeName} 
                    >
                        <span className="text-2xl font-semibold">
                            {state.currentNode.nodeName}
                        </span>
                    </NodeNameEditor>
                    <span className="text-gray-500 font-medium capitalize">Function</span>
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
            
            <div className="flex flex-col gap-2 p-4">
                <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold text-lg">Parameters</div>
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button variant="outline" className="dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800" size="sm" onClick={handleOpenDialog}>
                                <Settings className="w-4 h-4 mr-2" />
                                Edit Parameters
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px] dark:bg-m-black/70 dark:text-white">
                            <DialogHeader>
                                <DialogTitle>Edit Function Parameters</DialogTitle>
                            </DialogHeader>
                            
                            <div className="flex flex-col gap-3 py-4">
                                {tempParameters.map((param, idx) => (
                                    <div key={idx} className="flex flex-row gap-2 items-center">
                                        <Input
                                            value={param.name}
                                            onChange={e => handleParamChange(idx, "name", e.target.value)}
                                            placeholder="Parameter name"
                                            className="flex-1"
                                        />
                                        <Input
                                            value={param.typeString}
                                            onChange={e => handleParamChange(idx, "typeString", e.target.value)}
                                            placeholder="Type"
                                            className="w-32 font-mono"
                                        />
                                        <Button variant="ghost" size="icon" className="hover:bg-red-500/10" onClick={() => handleRemove(idx)}>
                                            <Trash2 className="w-4 h-4 text-red-500" />
                                        </Button>
                                    </div>
                                ))}
                                
                                <div className="flex flex-row gap-2 items-center pt-2 border-t">
                                    <Input
                                        value={newParam.name}
                                        onChange={e => setNewParam(p => ({ ...p, name: e.target.value }))}
                                        placeholder="New parameter name"
                                        className="flex-1"
                                    />
                                    <Input
                                        value={newParam.typeString}
                                        onChange={e => setNewParam(p => ({ ...p, typeString: e.target.value }))}
                                        placeholder="Type"
                                        className="w-32 font-mono"
                                    />
                                    <Button variant="ghost" size="icon" className="hover:bg-green-500/10" onClick={handleAdd}>
                                        <Plus className="w-4 h-4 text-green-500" />
                                    </Button>
                                </div>
                            </div>
                            
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="dark:bg-m-black">
                                    Cancel
                                </Button>
                                <Button className="dark:bg-m-accent dark:text-m-black dark:hover:bg-m-white transition-colors duration-300" onClick={handleUpdate}>
                                    Update Parameters
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
                
                {/* Display current parameters */}
                <div className="flex flex-col gap-2 p-2 rounded-sm bg-m-primary-shallow/20">
                    {parameters.length === 0 ? (
                        <div className="text-gray-500 text-sm italic">No parameters defined</div>
                    ) : (
                        parameters.map((param, idx) => (
                            <div key={idx} className="flex flex-row gap-2 items-center rounded-sm p-2 bg-m-primary-shallow/20 border border-m-primary-shallow/50">
                                <span className="font-medium mr-auto">{param.name}</span>
                                <TypeDisplay type={param.typeString} />
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}