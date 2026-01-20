"use client";

import { useMemo, useState, useEffect } from "react";
import { Plus, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Button } from "~/app/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "~/app/components/ui/dropdown-menu";
import type { Value, WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import { useControl } from "../reducer";
import { randomUUID } from "@edit/utils";
import { MULTYX_VALUE_MIME, useValueDrop } from "../../graphview/components/parameters/valuedrop";
import { EntityEditorDialog } from "./entityEditor";

type EntityNode = WorkspaceNode<"entity">;

type Props = {
    entities: EntityNode[];
};

function EditableEntityLabel({ 
    obj, 
    dragValue,
    isEditing,
    setIsEditing
}: { 
    obj: EntityNode; 
    dragValue: Value<"entity">;
    isEditing: boolean;
    setIsEditing: (val: boolean) => void;
}) {
    const { editor } = useEditor();
    const { setDragged } = useValueDrop();
    const [name, setName] = useState(obj.node.name);

    useEffect(() => {
        setName(obj.node.name);
    }, [obj.node.name]);

    const handleBlur = () => {
        if (!isEditing) return;
        setIsEditing(false);
        if (name.trim() && name !== obj.node.name) {
            editor.updateNodeName(obj.id, name.trim());
        } else {
            setName(obj.node.name);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleBlur();
        } else if (e.key === "Escape") {
            e.preventDefault();
            setIsEditing(false);
            setName(obj.node.name);
        }
    };

    return (
        <div
            className="inline-flex select-none max-w-full"
            draggable={!isEditing}
            onDragStart={(e) => {
                if (isEditing) {
                    e.preventDefault();
                    return;
                }
                e.dataTransfer.effectAllowed = "copy";
                e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(dragValue));
                e.dataTransfer.setData("text/plain", JSON.stringify(dragValue));
                setDragged({ expr: dragValue, mode: "copy" });
            }}
            onDragEnd={() => setDragged(null)}
        >
            {isEditing ? (
                <input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-transparent font-header border-b border-slate-300 dark:border-slate-700 outline-none text-slate-900 dark:text-slate-100 font-medium text-sm w-full placeholder:text-slate-400"
                />
            ) : (
                <span 
                    className="font-medium text-sm font-header text-slate-900 dark:text-slate-100 cursor-text truncate max-w-[150px] hover:text-m-accent transition-colors" 
                    onClick={(e) => {
                        e.stopPropagation();
                        setIsEditing(true);
                    }}
                >
                    {obj.node.name}
                </span>
            )}
        </div>
    );
}

export default function EntitiesTab({ entities }: Props) {
    const { state, editor } = useEditor();
    const control = useControl();
    const [editingEntityId, setEditingEntityId] = useState<string | null>(null);
    const [renamingEntityId, setRenamingEntityId] = useState<string | null>(null);

    const editingEntity = useMemo(() => {
        return editingEntityId ? entities.find(o => o.id === editingEntityId) : null;
    }, [editingEntityId, entities]);

    const createEntity = () => {
        const base = "Entity";
        const taken = new Set(entities.map((o) => o.node.name));
        let name = base;
        let i = 2;
        while (taken.has(name)) {
            name = `${base} ${i}`;
            i += 1;
        }

        const nodeId = randomUUID();
        editor.createBasisNode("entity", name, nodeId);
        control.selectSubcategory(nodeId);
    };

    return (
        <>
            <div className="h-full flex flex-col">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Entities</div>
                            <div className="text-sm text-slate-700 dark:text-slate-300">
                                Visual entities that appear in your game.
                            </div>
                        </div>
                    </div>
                </div>
                <ScrollArea className="flex-1">
                    <div className="p-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {entities.map((obj) => {
                                const dragValue: Value<"entity"> = {
                                    nodeType: "value",
                                    isLiteral: true,
                                    type: "entity",
                                    value: obj.id,
                                };

                                const imageUrl = state.entityImageRefs[obj.id]?.src;

                                return (
                                    <div
                                        key={obj.id}
                                        className="flex flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-shadow h-[200px]"
                                    >
                                        {/* Header */}
                                        <div className="flex items-start justify-between p-3 gap-2">
                                            <div className="min-w-0">
                                                <EditableEntityLabel 
                                                    obj={obj} 
                                                    dragValue={dragValue} 
                                                    isEditing={renamingEntityId === obj.id}
                                                    setIsEditing={(val) => setRenamingEntityId(val ? obj.id : null)}
                                                />
                                            </div>
                                            <div className="flex items-center gap-0.5 shrink-0">
                                                <Button 
                                                    size="icon" 
                                                    className="h-8 w-8 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 transition-colors"
                                                    onClick={() => setEditingEntityId(obj.id)}
                                                    title="Edit image"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button 
                                                            size="icon" 
                                                            className="h-8 w-8 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 transition-colors"
                                                        >
                                                            <MoreVertical className="w-4 h-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem 
                                                            onClick={() => editor.deleteNode(obj.id)}
                                                            className="text-red-500 focus:text-red-500 focus:bg-red-50 dark:focus:bg-red-950/50"
                                                        >
                                                            <Trash2 className="w-4 h-4 mr-2" />
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </div>

                                        {/* Image Content */}
                                        <div className="flex-1 flex items-center justify-center p-4 pt-0 overflow-hidden">
                                            {imageUrl ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={imageUrl}
                                                    alt={obj.node.name}
                                                    className="max-w-full max-h-full object-contain"
                                                    crossOrigin="anonymous"
                                                />
                                            ) : (
                                                <div className="flex flex-col items-center gap-2 text-slate-400">
                                                    <div className="text-xs">No image</div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}

                            {/* Create New Entity Card */}
                            <button
                                onClick={createEntity}
                                className="flex flex-col items-center justify-center p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all group min-h-[200px]"
                            >
                                <Plus className="w-10 h-10 text-slate-400 dark:text-slate-400 mb-3 group-hover:scale-110 transition-transform" />
                                <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Create new entity</span>
                            </button>
                        </div>
                    </div>
                </ScrollArea>
            </div>

            {editingEntity && (
                <EntityEditorDialog
                    entity={editingEntity}
                    isOpen={!!editingEntityId}
                    onClose={() => setEditingEntityId(null)}
                />
            )}
        </>
    );
}





