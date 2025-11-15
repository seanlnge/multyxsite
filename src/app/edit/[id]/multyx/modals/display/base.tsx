import type { WorkspaceNode, DisplayNodeType, StyleSchema, ActionSchema } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import { useState, type ReactNode } from "react";

import { Button } from "~/app/components/ui/button";
import { Pencil, Trash2, Plus } from "lucide-react";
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
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "~/app/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "~/app/components/ui/select";
import { Input } from "~/app/components/ui/input";
import { getNodeInfo } from "../../nodes/nodeInfo";
import { capitalize } from "../../utils";

export default function BaseDisplayModal({ 
    node,
    extraSections,
    defaultOpenSections = ["position", "style", "actions"]
}: { 
    node: WorkspaceNode<DisplayNodeType>;
    extraSections?: ReactNode[];
    defaultOpenSections?: string[];
}) {
    const { state, editor } = useEditor();
    const [isAddActionDialogOpen, setIsAddActionDialogOpen] = useState(false);

    const openActionCode = (actionName: string) => {
        const actionCode = node.node.actions[actionName as keyof typeof node.node.actions];
        if (actionCode?.uuid) editor.openCode(actionCode.uuid);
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

    const addAction = (actionName: string) => {
        editor.addDisplayAction(node.nodeId, actionName, true);
        setIsAddActionDialogOpen(false);
    };

    // Helper function to render field input based on type
    const renderFieldInput = (fieldName: string, value: string | number | undefined, onUpdate: (value: string | number | undefined) => void) => {
        const fieldNameLower = fieldName.toLowerCase();
        const isColor = fieldNameLower.includes('color');
        const isNumber = typeof value === 'number';
        const isAnchor = fieldName === 'anchor';
        const isParent = fieldName === 'parent';
        const isPositionDimension = ['x', 'y', 'width', 'height'].includes(fieldName);
        const isStyleDimensionWithUnit = ['width', 'radius', 'size'].includes(fieldName) && typeof value === 'string';

        if (isColor) {
            return (
                <Input
                    type="color"
                    defaultValue={value}
                    onBlur={(e) => onUpdate(e.target.value)}
                    className="w-[180px]"
                />
            );
        }

        if (isAnchor) {
            const anchorOptions = ['center', 'left', 'right', 'top', 'bottom', 'topleft', 'topright', 'bottomleft', 'bottomright'];
            const formatAnchorLabel = (option: string) => {
                if (option.includes('top') && option.includes('left')) return 'Top Left';
                if (option.includes('top') && option.includes('right')) return 'Top Right';
                if (option.includes('bottom') && option.includes('left')) return 'Bottom Left';
                if (option.includes('bottom') && option.includes('right')) return 'Bottom Right';
                return option.charAt(0).toUpperCase() + option.slice(1);
            };
            return (
                <Select value={value as string} onValueChange={(val) => onUpdate(val)}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {anchorOptions.map((option) => (
                            <SelectItem key={option} value={option}>
                                {formatAnchorLabel(option)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            );
        }

        if (isParent) {
            // Get all nodes in the display (siblings)
            const activeNode = state.nodes[state.activeTab];
            const siblingNodeIds = activeNode && 'children' in activeNode.node ? activeNode.node.children : [];
            const siblingNodes = siblingNodeIds
                .map((id: string) => state.nodes[id])
                .filter(n => n && n.nodeId !== node.nodeId);
            
            return (
                <Select value={String(value ?? "none")} onValueChange={(val) => onUpdate(val === "none" ? undefined : val)}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {siblingNodes.filter(s => s !== undefined).map(sibling => (
                            <SelectItem key={sibling.nodeId} value={sibling.nodeId}>
                                {sibling.nodeName}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            );
        }

        if (isPositionDimension || isStyleDimensionWithUnit) {
            // Parse the current value to extract number and unit
            // Handle legacy numeric values by converting to string with px
            // For x and y, allow negative values; for width/height/size/radius, only positive
            let numValue = '0';
            let unit: 'px' | '%' = 'px';
            const allowNegative = ['x', 'y'].includes(fieldName);
            
            if (typeof value === 'number') {
                // Legacy numeric value - convert to px
                numValue = value.toString();
                unit = 'px';
            } else if (typeof value === 'string') {
                // Allow negative for x and y, positive only for others
                const regex = allowNegative 
                    ? /^(-?\d+(?:\.\d+)?)(px|%)$/ 
                    : /^(\d+(?:\.\d+)?)(px|%)$/;
                const match = value.match(regex);
                if (match) {
                    numValue = match[1]!;
                    unit = match[2] as 'px' | '%';
                }
            }

            return (
                <div className="flex gap-1 w-[180px]">
                    <Input
                        type="number"
                        defaultValue={numValue}
                        onBlur={(e) => onUpdate(`${e.target.value}${unit}`)}
                        className="flex-1"
                        key={`${value}-input`}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        className="w-[50px] px-2 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
                        onClick={() => {
                            const newUnit = unit === 'px' ? '%' : 'px';
                            onUpdate(`${numValue}${newUnit}`);
                        }}
                    >
                        {unit}
                    </Button>
                </div>
            );
        }

        if (isNumber) {
            return (
                <Input
                    type="number"
                    defaultValue={value}
                    onBlur={(e) => onUpdate(parseFloat(e.target.value) || 0)}
                    className="w-[180px]"
                    key={`${value}-number`}
                />
            );
        }

        // Default to text input for strings
        return (
            <Input
                type="text"
                defaultValue={value ?? ''}
                onBlur={(e) => onUpdate(e.target.value)}
                className="w-[180px]"
                key={`${value}-text`}
            />
        );
    };

    const actions: ActionSchema = node.node.actions;
    const actionFields = ['onClick', 'onHover', 'onFocus', 'onBlur', 'onMouseEnter', 'onMouseLeave', 'onMouseMove', 'onMouseDown', 'onMouseUp'];
    const availableActions = actionFields.filter(field => !actions[field as keyof ActionSchema]);

    // Separate style into nested objects and top-level fields
    const style = node.node.style;
    const nestedStyleKeys: string[] = [];
    const topLevelStyleKeys: string[] = [];
    
    Object.entries(style).forEach(([key, value]) => {
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            nestedStyleKeys.push(key);
        } else {
            topLevelStyleKeys.push(key);
        }
    });

    // Helper to render simplified style sections
    const renderStyleSection = (sectionKey: string, sectionData: Record<string, string | number | undefined>) => {
        if (sectionKey === 'border') {
            return (
                <div className="space-y-3">
                    {sectionData.color && (
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Color</span>
                            {renderFieldInput('color', sectionData.color as string, (newValue) => {
                                editor.updateNode(node.nodeId, {
                                    node: { style: { border: { color: newValue as string } } }
                                });
                            })}
                        </div>
                    )}
                    {sectionData.width !== undefined && (
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Width</span>
                            {renderFieldInput('width', sectionData.width, (newValue) => {
                                editor.updateNode(node.nodeId, {
                                    node: { style: { border: { width: newValue as string } } }
                                });
                            })}
                        </div>
                    )}
                    {sectionData.radius !== undefined && (
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Radius</span>
                            {renderFieldInput('radius', sectionData.radius, (newValue) => {
                                editor.updateNode(node.nodeId, {
                                    node: { style: { border: { radius: newValue as string } } }
                                });
                            })}
                        </div>
                    )}
                </div>
            );
        }

        if (sectionKey === 'background') {
            return (
                <div className="space-y-3">
                    {sectionData.color && (
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Color</span>
                            {renderFieldInput('color', sectionData.color as string, (newValue) => {
                                editor.updateNode(node.nodeId, {
                                    node: { style: { background: { color: newValue as string } } }
                                });
                            })}
                        </div>
                    )}
                </div>
            );
        }

        if (sectionKey === 'text') {
            return (
                <div className="space-y-3">
                    {sectionData.color && (
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Color</span>
                            {renderFieldInput('color', sectionData.color as string, (newValue) => {
                                editor.updateNode(node.nodeId, {
                                    node: { style: { text: { color: newValue as string } } as Partial<StyleSchema> }
                                });
                            })}
                        </div>
                    )}
                    {sectionData.size !== undefined && (
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Size</span>
                            {renderFieldInput('size', sectionData.size, (newValue) => {
                                editor.updateNode(node.nodeId, {
                                    node: { style: { text: { size: newValue as string } } as Partial<StyleSchema> }
                                });
                            })}
                        </div>
                    )}
                    {sectionData.align && (
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Align</span>
                            {renderFieldInput('align', sectionData.align as string, (newValue) => {
                                editor.updateNode(node.nodeId, {
                                    node: { style: { text: { align: newValue as string } } as Partial<StyleSchema> }
                                });
                            })}
                        </div>
                    )}
                </div>
            );
        }

        // Default rendering for other sections
        return (
            <div className="flex flex-col gap-3">
                {Object.entries(sectionData).map(([fieldName, value]) => (
                    <div key={fieldName} className="flex items-center justify-between">
                        <span className="text-sm font-medium capitalize">
                            {fieldName.replace(/([A-Z])/g, ' $1').trim()}
                        </span>
                        {renderFieldInput(fieldName, value, (newValue) => {
                            editor.updateNode(node.nodeId, {
                                node: {
                                    style: {
                                        [sectionKey]: {
                                            [fieldName]: newValue
                                        }
                                    }
                                }
                            });
                        })}
                    </div>
                ))}
            </div>
        );
    };
    
    const openOrCreateLifecycle = (lifecycle: "initialize" | "update") => {
        const lifecycleCode = node.node[lifecycle];
        if (lifecycleCode?.uuid) {
            editor.openCode(lifecycleCode.uuid);
        } else {
            editor.addDisplayLifecycle(node.nodeId, lifecycle, true);
        }
    };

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
                    <span className="text-gray-500 font-medium capitalize">{capitalize(node.nodeType)}</span>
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
            
            {/* Lifecycle chips */}
            <div className="px-4 pb-2 flex gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    className="bg-green-50 border-green-200 hover:bg-green-100 dark:bg-green-950/30 dark:border-green-800/50 dark:hover:bg-green-900/40"
                    onClick={() => openOrCreateLifecycle("initialize")}
                >
                    <Pencil className="w-3 h-3 mr-1 text-green-600 dark:text-green-400" />
                    Initialize
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    className="bg-amber-50 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/30 dark:border-amber-800/50 dark:hover:bg-amber-900/40"
                    onClick={() => openOrCreateLifecycle("update")}
                >
                    <Pencil className="w-3 h-3 mr-1 text-amber-600 dark:text-amber-400" />
                    Update
                </Button>
            </div>
            
            <div className="p-4 h-full w-full flex flex-col gap-1">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    {getNodeInfo(node.nodeType).longDescription}
                </div>
                
                <Accordion type="multiple" defaultValue={defaultOpenSections} className="w-full">
                    {extraSections}
                    {/* Position Accordion */}
                    {"position" in node.node && <AccordionItem value="position">
                        <AccordionTrigger className="font-semibold text-lg">Position</AccordionTrigger>
                        <AccordionContent>
                            <div className="flex flex-col gap-3">
                                {Object.entries(node.node.position)
                                    .filter(([fieldName]) => !['opacity', 'scale', 'parent'].includes(fieldName))
                                    .map(([fieldName, value]) => (
                                        <div key={fieldName} className="flex items-center justify-between">
                                            <span className="text-sm font-medium capitalize">
                                                {fieldName.replace(/([A-Z])/g, ' $1').trim()}
                                            </span>
                                            {renderFieldInput(fieldName, value, (newValue) => {
                                                editor.updateNode(node.nodeId, {
                                                    node: {
                                                        position: {
                                                            [fieldName]: newValue
                                                        }
                                                    }
                                                });
                                            })}
                                        </div>
                                    ))}
                                {/* Parent field - always show for display nodes (not main display) */}
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Parent</span>
                                    {renderFieldInput('parent', node.node.position.parent, (newValue) => {
                                        editor.updateNode(node.nodeId, {
                                            node: {
                                                position: {
                                                    parent: newValue as string | undefined
                                                }
                                            }
                                        });
                                    })}
                                </div>
                            </div>
                        </AccordionContent>
                    </AccordionItem>}

                    {/* Style Accordion */}
                    {node.node.style && <AccordionItem value="style">
                        <AccordionTrigger className="font-semibold text-lg">Style</AccordionTrigger>
                        <AccordionContent>
                            <Accordion 
                                type="multiple" 
                                defaultValue={[
                                    ...nestedStyleKeys,
                                    ...(topLevelStyleKeys.length > 0 ? ['general'] : [])
                                ]} 
                                className="w-full"
                            >
                                {nestedStyleKeys.map((nestedKey) => (
                                    <AccordionItem key={nestedKey} value={nestedKey}>
                                        <AccordionTrigger className="text-sm capitalize hover:no-underline">
                                            <span className="font-medium">{nestedKey}</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pt-2">
                                            {renderStyleSection(nestedKey, style[nestedKey as keyof typeof style] as Record<string, string | number | undefined>)}
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                                {topLevelStyleKeys.length > 0 && (
                                    <AccordionItem value="general">
                                        <AccordionTrigger className="text-sm hover:no-underline">
                                            <span className="font-medium">General</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pt-2">
                                            <div className="flex flex-col gap-3">
                                                {topLevelStyleKeys.map((fieldName) => (
                                                    <div key={fieldName} className="flex items-center justify-between">
                                                        <span className="text-sm font-medium capitalize">
                                                            {fieldName.replace(/([A-Z])/g, ' $1').trim()}
                                                        </span>
                                                        {renderFieldInput(fieldName, style[fieldName as keyof typeof style] as string | number | undefined, (newValue) => {
                                                            editor.updateNode(node.nodeId, {
                                                                node: {
                                                                    style: {
                                                                        [fieldName]: newValue
                                                                    }
                                                                }
                                                            });
                                                        })}
                                                    </div>
                                                ))}
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                )}
                            </Accordion>
                        </AccordionContent>
                    </AccordionItem>}

                    {/* Actions Accordion */}
                    <AccordionItem value="actions">
                        <div className="flex items-center">
                            <AccordionTrigger className="font-semibold text-lg flex-1">
                                Actions
                            </AccordionTrigger>
                            <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-7 px-2 mr-4 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                                onClick={() => setIsAddActionDialogOpen(true)}
                            >
                                <Plus className="w-3 h-3 mr-1" />
                                Add
                            </Button>
                        </div>
                        <AccordionContent>
                            <div className="flex flex-col gap-2">
                                {Object.entries(actions).filter(([_, actionValue]) => actionValue).length === 0 ? (
                                    <div className="text-sm text-gray-500 dark:text-gray-400 italic">No actions defined</div>
                                ) : (
                                    Object.entries(actions)
                                        .filter(([_, actionValue]) => actionValue)
                                        .map(([actionName]) => (
                                            <div key={actionName} className="flex items-center justify-between p-3 rounded-md border bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/50">
                                                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{actionName}</span>
                                                <div className="flex gap-1">
                                                    <Button 
                                                        variant="ghost" 
                                                        size="icon" 
                                                        className="hover:bg-blue-500/10 h-8 w-8"
                                                        onClick={() => openActionCode(actionName)}
                                                    >
                                                        <Pencil className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                                    </Button>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button 
                                                                variant="ghost" 
                                                                size="icon" 
                                                                className="hover:bg-red-500/10 h-8 w-8"
                                                            >
                                                                <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" />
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
                                                                    className="bg-red-500 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700"
                                                                >
                                                                    Delete
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </div>
                                        ))
                                )}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>

            {/* Add Action Dialog */}
            <Dialog open={isAddActionDialogOpen} onOpenChange={setIsAddActionDialogOpen}>
                <DialogContent className="sm:max-w-md bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
                    <DialogHeader>
                        <DialogTitle className="text-gray-900 dark:text-gray-100">Add Action</DialogTitle>
                        <DialogDescription className="text-gray-600 dark:text-gray-400">
                            Select an action to add to this node.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-2 py-4">
                        {availableActions.length === 0 ? (
                            <div className="text-sm text-gray-500 dark:text-gray-400 italic text-center py-4">
                                All actions have been added
                            </div>
                        ) : (
                            availableActions.map((actionName) => (
                                <Button
                                    key={actionName}
                                    variant="outline"
                                    className="w-full justify-start bg-white hover:bg-blue-50 dark:bg-gray-800 dark:hover:bg-blue-950/30 dark:border-gray-700 dark:text-gray-100"
                                    onClick={() => addAction(actionName)}
                                >
                                    {actionName}
                                </Button>
                            ))
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsAddActionDialogOpen(false)} className="bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100">
                            Cancel
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}