import type { WorkspaceNode, DisplayNodeType } from "../../reducer/types";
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
    node: WorkspaceNode<Exclude<DisplayNodeType, "display">>;
    extraSections?: ReactNode[];
    defaultOpenSections?: string[];
}) {
    const { editor } = useEditor();
    const [isAddActionDialogOpen, setIsAddActionDialogOpen] = useState(false);

    const openActionCode = (actionName: string) => {
        const actionCode = (node.node.actions as any)[actionName];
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
    const renderFieldInput = (fieldName: string, value: any, onUpdate: (value: any) => void) => {
        const fieldNameLower = fieldName.toLowerCase();
        const isColor = fieldNameLower.includes('color');
        const isNumber = typeof value === 'number';
        const isAnchor = fieldName === 'anchor';
        const isParent = fieldName === 'parent';
        const isPositionDimension = ['x', 'y', 'width', 'height'].includes(fieldName);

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
                <Select value={value} onValueChange={onUpdate}>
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
            const { state } = useEditor();
            const activeNode = state.nodes[state.activeTab];
            const siblingNodeIds = activeNode && 'children' in activeNode.node ? activeNode.node.children : [];
            const siblingNodes = siblingNodeIds
                .map((id: string) => state.nodes[id])
                .filter((n: any) => n && n.nodeId !== node.nodeId);
            
            return (
                <Select value={value || "none"} onValueChange={(val) => onUpdate(val === "none" ? undefined : val)}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {siblingNodes.map((sibling: any) => (
                            <SelectItem key={sibling.nodeId} value={sibling.nodeId}>
                                {sibling.nodeName}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            );
        }

        if (isPositionDimension) {
            // Parse the current value to extract number and unit
            // Handle legacy numeric values by converting to string with px
            let numValue = '0';
            let unit: 'px' | '%' = 'px';
            
            if (typeof value === 'number') {
                // Legacy numeric value - convert to px
                numValue = value.toString();
                unit = 'px';
            } else if (typeof value === 'string') {
                const match = value.match(/^(\d+(?:\.\d+)?)(px|%)$/);
                if (match) {
                    numValue = match[1]!;
                    unit = match[2] as 'px' | '%';
                }
            }

            return (
                <div className="flex gap-1 w-[180px]">
                    <Input
                        type="number"
                        value={numValue}
                        onChange={(e) => onUpdate(`${e.target.value}${unit}`)}
                        className="flex-1"
                    />
                    <Select value={unit} onValueChange={(newUnit) => onUpdate(`${numValue}${newUnit}`)}>
                        <SelectTrigger className="w-[60px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="px">px</SelectItem>
                            <SelectItem value="%">%</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            );
        }

        if (isNumber) {
            return (
                <Input
                    type="number"
                    value={value}
                    onChange={(e) => onUpdate(parseFloat(e.target.value) || 0)}
                    className="w-[180px]"
                />
            );
        }

        // Default to text input for strings
        return (
            <Input
                type="text"
                value={value || ''}
                onChange={(e) => onUpdate(e.target.value)}
                className="w-[180px]"
            />
        );
    };

    const actions = node.node.actions as any;
    const actionFields = ['onClick', 'onHover', 'onFocus', 'onBlur', 'onMouseEnter', 'onMouseLeave', 'onMouseMove', 'onMouseDown', 'onMouseUp'];
    const availableActions = actionFields.filter(field => !actions[field]);

    // Separate style into nested objects and top-level fields
    const style = node.node.style as any;
    const nestedStyleKeys: string[] = [];
    const topLevelStyleKeys: string[] = [];
    
    Object.entries(style).forEach(([key, value]) => {
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            nestedStyleKeys.push(key);
        } else {
            topLevelStyleKeys.push(key);
        }
    });
    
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
            
            <div className="p-4 h-full w-full flex flex-col gap-1">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    {getNodeInfo(node.nodeType).longDescription}
                </div>
                
                <Accordion type="multiple" defaultValue={defaultOpenSections} className="w-full">
                    {extraSections}
                    {/* Position Accordion */}
                    <AccordionItem value="position">
                        <AccordionTrigger className="font-semibold text-lg">Position</AccordionTrigger>
                        <AccordionContent>
                            <div className="flex flex-col gap-3">
                                {Object.entries(node.node.position).map(([fieldName, value]) => (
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
                            </div>
                        </AccordionContent>
                    </AccordionItem>

                    {/* Style Accordion */}
                    <AccordionItem value="style">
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
                                        <AccordionTrigger className="text-sm capitalize">{nestedKey}</AccordionTrigger>
                                        <AccordionContent>
                                            <div className="flex flex-col gap-3">
                                                {Object.entries(style[nestedKey] as any).map(([fieldName, value]) => (
                                                    <div key={fieldName} className="flex items-center justify-between">
                                                        <span className="text-sm font-medium capitalize">
                                                            {fieldName.replace(/([A-Z])/g, ' $1').trim()}
                                                        </span>
                                                        {renderFieldInput(fieldName, value, (newValue) => {
                                                            editor.updateNode(node.nodeId, {
                                                                node: {
                                                                    style: {
                                                                        [nestedKey]: {
                                                                            [fieldName]: newValue
                                                                        }
                                                                    }
                                                                }
                                                            });
                                                        })}
                                                    </div>
                                                ))}
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                                {topLevelStyleKeys.length > 0 && (
                                    <AccordionItem value="general">
                                        <AccordionTrigger className="text-sm">General</AccordionTrigger>
                                        <AccordionContent>
                                            <div className="flex flex-col gap-3">
                                                {topLevelStyleKeys.map((fieldName) => (
                                                    <div key={fieldName} className="flex items-center justify-between">
                                                        <span className="text-sm font-medium capitalize">
                                                            {fieldName.replace(/([A-Z])/g, ' $1').trim()}
                                                        </span>
                                                        {renderFieldInput(fieldName, style[fieldName], (newValue) => {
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
                    </AccordionItem>

                    {/* Actions Accordion */}
                    <AccordionItem value="actions">
                        <AccordionTrigger className="font-semibold text-lg">Actions</AccordionTrigger>
                        <AccordionContent>
                            <div className="flex flex-col gap-2">
                                {Object.entries(actions).filter(([_, actionValue]) => actionValue).length === 0 ? (
                                    <div className="text-sm text-gray-500 italic">No actions defined</div>
                                ) : (
                                    Object.entries(actions)
                                        .filter(([_, actionValue]) => actionValue)
                                        .map(([actionName]) => (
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
                                        ))
                                )}
                                <Dialog open={isAddActionDialogOpen} onOpenChange={setIsAddActionDialogOpen}>
                                    <Button 
                                        variant="outline" 
                                        className="w-full mt-2"
                                        onClick={() => setIsAddActionDialogOpen(true)}
                                    >
                                        <Plus className="w-4 h-4 mr-2" />
                                        Add Action
                                    </Button>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Add Action</DialogTitle>
                                            <DialogDescription>
                                                Select an action to add to this node.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="flex flex-col gap-2 py-4">
                                            {availableActions.length === 0 ? (
                                                <div className="text-sm text-gray-500 italic text-center py-4">
                                                    All actions have been added
                                                </div>
                                            ) : (
                                                availableActions.map((actionName) => (
                                                    <Button
                                                        key={actionName}
                                                        variant="outline"
                                                        className="w-full justify-start"
                                                        onClick={() => addAction(actionName)}
                                                    >
                                                        {actionName}
                                                    </Button>
                                                ))
                                            )}
                                        </div>
                                        <DialogFooter>
                                            <Button variant="outline" onClick={() => setIsAddActionDialogOpen(false)}>
                                                Cancel
                                            </Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>
        </div>
    );
}