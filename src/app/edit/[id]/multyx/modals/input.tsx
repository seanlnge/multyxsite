"use client";

import { Button } from "~/app/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import NodeNameEditor from "~/app/components/editor/nodenameeditor";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "~/app/components/ui/accordion";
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "~/app/components/ui/select";
import { Input } from "~/app/components/ui/input";
import { Checkbox } from "~/app/components/ui/checkbox";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import { getNodeInfo } from "../nodes/nodeInfo";

export default function InputModal({ node }: { node: WorkspaceNode<"input"> }) {
    const { state, editor } = useEditor();
    
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;

    const updatePosition = (field: string, value: any) => {
        editor.updateNode(node.nodeId, {
            node: {
                position: {
                    [field]: value
                }
            }
        });
    };

    const updateStyle = (field: string, value: any, nested?: string) => {
        if (nested) {
            editor.updateNode(node.nodeId, {
                node: {
                    style: {
                        [nested]: {
                            [field]: value
                        }
                    }
                }
            });
        } else {
            editor.updateNode(node.nodeId, {
                node: {
                    style: {
                        [field]: value
                    }
                }
            });
        }
    };

    const updateInputProperty = (field: string, value: any) => {
        editor.updateNode(node.nodeId, {
            node: {
                [field]: value
            }
        });
    };

    const deleteAction = (actionName: string) => {
        editor.updateNode(node.nodeId, {
            node: {
                actions: {
                    [actionName]: undefined
                }
            }
        });
    };

    const openActionCode = (actionName: string) => {
        const actionCode = (node.node.actions as any)[actionName];
        if (actionCode?.uuid && state.codes[actionCode.uuid]) {
            editor.load(actionCode.uuid);
        }
    };

    const actions = node.node.actions as any;
    const actionFields = ['onClick', 'onHover', 'onFocus', 'onBlur', 'onMouseEnter', 'onMouseLeave', 'onMouseMove', 'onMouseDown', 'onMouseUp'];
    const existingActions = actionFields.filter(field => actions[field]);
    
    return (
        <div>
            <div className="flex flex-row gap-2 p-4 items-center justify-between h-18">
                <h1 className="flex flex-row gap-2 items-center truncate">
                    <NodeNameEditor 
                        nodeId={node.nodeId} 
                        nodeName={node.nodeName} 
                    >
                        <span className="text-2xl font-semibold">
                            {node.nodeName}
                        </span>
                    </NodeNameEditor>
                    <span className="text-gray-500 font-medium capitalize">Input</span>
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
                                Are you sure you want to delete &quot;{node.nodeName}&quot;? This action cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                                onClick={() => editor.delete(node.nodeId)}
                                className="bg-red-500 hover:bg-red-600"
                            >
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
            
            <div className="p-4 h-full w-full flex flex-col gap-1">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    {getNodeInfo("input").longDescription}
                </div>
                
                <Accordion type="multiple" defaultValue={["properties", "position", "style", "actions"]} className="w-full">
                    {/* Input Properties */}
                    <AccordionItem value="properties">
                        <AccordionTrigger className="font-semibold text-lg">Properties</AccordionTrigger>
                        <AccordionContent>
                            <div className="flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Type</span>
                                    <Select
                                        value={node.node.type}
                                        onValueChange={(value) => updateInputProperty('type', value)}
                                    >
                                        <SelectTrigger className="w-[180px]">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="text">Text</SelectItem>
                                            <SelectItem value="number">Number</SelectItem>
                                            <SelectItem value="email">Email</SelectItem>
                                            <SelectItem value="password">Password</SelectItem>
                                            <SelectItem value="tel">Tel</SelectItem>
                                            <SelectItem value="url">URL</SelectItem>
                                            <SelectItem value="search">Search</SelectItem>
                                            <SelectItem value="date">Date</SelectItem>
                                            <SelectItem value="time">Time</SelectItem>
                                            <SelectItem value="datetime-local">DateTime Local</SelectItem>
                                            <SelectItem value="month">Month</SelectItem>
                                            <SelectItem value="week">Week</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Placeholder</span>
                                    <Input
                                        type="text"
                                        value={node.node.placeholder ?? ''}
                                        onChange={(e) => updateInputProperty('placeholder', e.target.value)}
                                        className="w-[180px]"
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Value</span>
                                    <Input
                                        type="text"
                                        value={node.node.value ?? ''}
                                        onChange={(e) => updateInputProperty('value', e.target.value)}
                                        className="w-[180px]"
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Disabled</span>
                                    <Checkbox
                                        checked={node.node.disabled}
                                        onCheckedChange={(checked) => updateInputProperty('disabled', checked)}
                                    />
                                </div>
                            </div>
                        </AccordionContent>
                    </AccordionItem>

                    {/* Position Accordion */}
                    <AccordionItem value="position">
                        <AccordionTrigger className="font-semibold text-lg">Position</AccordionTrigger>
                        <AccordionContent>
                            <div className="flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Anchor</span>
                                    <Select
                                        value={node.node.position.anchor}
                                        onValueChange={(value) => updatePosition('anchor', value)}
                                    >
                                        <SelectTrigger className="w-[180px]">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="center">Center</SelectItem>
                                            <SelectItem value="left">Left</SelectItem>
                                            <SelectItem value="right">Right</SelectItem>
                                            <SelectItem value="top">Top</SelectItem>
                                            <SelectItem value="bottom">Bottom</SelectItem>
                                            <SelectItem value="topleft">Top Left</SelectItem>
                                            <SelectItem value="topright">Top Right</SelectItem>
                                            <SelectItem value="bottomleft">Bottom Left</SelectItem>
                                            <SelectItem value="bottomright">Bottom Right</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">X</span>
                                    <Input
                                        type="number"
                                        value={node.node.position.x}
                                        onChange={(e) => updatePosition('x', parseFloat(e.target.value))}
                                        className="w-[180px]"
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Y</span>
                                    <Input
                                        type="number"
                                        value={node.node.position.y}
                                        onChange={(e) => updatePosition('y', parseFloat(e.target.value))}
                                        className="w-[180px]"
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Width</span>
                                    <Input
                                        type="number"
                                        value={node.node.position.width}
                                        onChange={(e) => updatePosition('width', parseFloat(e.target.value))}
                                        className="w-[180px]"
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Height</span>
                                    <Input
                                        type="number"
                                        value={node.node.position.height}
                                        onChange={(e) => updatePosition('height', parseFloat(e.target.value))}
                                        className="w-[180px]"
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Z-Index</span>
                                    <Input
                                        type="number"
                                        value={node.node.position.zIndex}
                                        onChange={(e) => updatePosition('zIndex', parseFloat(e.target.value))}
                                        className="w-[180px]"
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Opacity</span>
                                    <Input
                                        type="number"
                                        step="0.1"
                                        min="0"
                                        max="1"
                                        value={node.node.position.opacity}
                                        onChange={(e) => updatePosition('opacity', parseFloat(e.target.value))}
                                        className="w-[180px]"
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Rotation</span>
                                    <Input
                                        type="number"
                                        value={node.node.position.rotation}
                                        onChange={(e) => updatePosition('rotation', parseFloat(e.target.value))}
                                        className="w-[180px]"
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Scale</span>
                                    <Input
                                        type="number"
                                        step="0.1"
                                        value={node.node.position.scale}
                                        onChange={(e) => updatePosition('scale', parseFloat(e.target.value))}
                                        className="w-[180px]"
                                    />
                                </div>
                            </div>
                        </AccordionContent>
                    </AccordionItem>

                    {/* Style Accordion */}
                    <AccordionItem value="style">
                        <AccordionTrigger className="font-semibold text-lg">Style</AccordionTrigger>
                        <AccordionContent>
                            <Accordion type="multiple" defaultValue={["background", "border", "general"]} className="w-full">
                                <AccordionItem value="background">
                                    <AccordionTrigger className="text-sm">Background</AccordionTrigger>
                                    <AccordionContent>
                                        <div className="flex flex-col gap-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium">Color</span>
                                                <Input
                                                    type="color"
                                                    value={node.node.style.background.color}
                                                    onChange={(e) => updateStyle('color', e.target.value, 'background')}
                                                    className="w-[180px]"
                                                />
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium">Opacity</span>
                                                <Input
                                                    type="number"
                                                    step="0.1"
                                                    min="0"
                                                    max="1"
                                                    value={node.node.style.background.opacity}
                                                    onChange={(e) => updateStyle('opacity', parseFloat(e.target.value), 'background')}
                                                    className="w-[180px]"
                                                />
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>

                                <AccordionItem value="border">
                                    <AccordionTrigger className="text-sm">Border</AccordionTrigger>
                                    <AccordionContent>
                                        <div className="flex flex-col gap-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium">Color</span>
                                                <Input
                                                    type="color"
                                                    value={node.node.style.border.color}
                                                    onChange={(e) => updateStyle('color', e.target.value, 'border')}
                                                    className="w-[180px]"
                                                />
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium">Width</span>
                                                <Input
                                                    type="number"
                                                    value={node.node.style.border.width}
                                                    onChange={(e) => updateStyle('width', parseFloat(e.target.value), 'border')}
                                                    className="w-[180px]"
                                                />
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium">Radius</span>
                                                <Input
                                                    type="number"
                                                    value={node.node.style.border.radius}
                                                    onChange={(e) => updateStyle('radius', parseFloat(e.target.value), 'border')}
                                                    className="w-[180px]"
                                                />
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>

                                <AccordionItem value="general">
                                    <AccordionTrigger className="text-sm">General</AccordionTrigger>
                                    <AccordionContent>
                                        <div className="flex flex-col gap-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium">Opacity</span>
                                                <Input
                                                    type="number"
                                                    step="0.1"
                                                    min="0"
                                                    max="1"
                                                    value={node.node.style.opacity}
                                                    onChange={(e) => updateStyle('opacity', parseFloat(e.target.value))}
                                                    className="w-[180px]"
                                                />
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium">Z-Index</span>
                                                <Input
                                                    type="number"
                                                    value={node.node.style.zIndex}
                                                    onChange={(e) => updateStyle('zIndex', parseFloat(e.target.value))}
                                                    className="w-[180px]"
                                                />
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium">Tailwind</span>
                                                <Input
                                                    type="text"
                                                    value={node.node.style.tailwind}
                                                    onChange={(e) => updateStyle('tailwind', e.target.value)}
                                                    className="w-[180px]"
                                                />
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            </Accordion>
                        </AccordionContent>
                    </AccordionItem>

                    {/* Actions Accordion */}
                    <AccordionItem value="actions">
                        <AccordionTrigger className="font-semibold text-lg">Actions</AccordionTrigger>
                        <AccordionContent>
                            {existingActions.length === 0 ? (
                                <div className="text-sm text-gray-500 italic">No actions defined</div>
                            ) : (
                                <div className="flex flex-col gap-2">
                                    {existingActions.map((actionName) => (
                                        <div key={actionName} className="flex items-center justify-between p-2 rounded-sm border bg-m-primary-shallow/20 border-m-primary-light/50">
                                            <span className="text-sm font-medium">{actionName}</span>
                                            <div className="flex gap-1">
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="hover:bg-blue-500/10 h-8 w-8"
                                                    onClick={() => openActionCode(actionName)}
                                                >
                                                    <Pencil className="w-4 h-4 text-blue-500" />
                                                </Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button 
                                                            variant="ghost" 
                                                            size="icon" 
                                                            className="hover:bg-red-500/10 h-8 w-8"
                                                        >
                                                            <Trash2 className="w-4 h-4 text-red-500" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Delete Action</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Are you sure you want to delete the {actionName} action? This action cannot be undone.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction 
                                                                onClick={() => deleteAction(actionName)}
                                                                className="bg-red-500 hover:bg-red-600"
                                                            >
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>
        </div>
    );
}

