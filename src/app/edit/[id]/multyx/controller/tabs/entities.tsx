"use client";

import { useMemo, useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Button } from "~/app/components/ui/button";
import type { Value, WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import { useControl } from "../reducer";
import { randomUUID } from "@edit/utils";
import { EntityComponent } from "../../graphview/components/parameters/entity";
import { MULTYX_VALUE_MIME, useValueDrop } from "../../graphview/components/parameters/valuedrop";
import { EntityEditorDialog } from "./entityEditor";

type EntityNode = WorkspaceNode<"entity">;

type Props = {
    entities: EntityNode[];
};

function EditableEntityLabel({ obj, dragValue }: { obj: EntityNode; dragValue: Value<"entity"> }) {
    const { editor } = useEditor();
    const { setDragged } = useValueDrop();
    const [isEditing, setIsEditing] = useState(false);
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
            className="inline-flex cursor-grab active:cursor-grabbing select-none"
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
            <EntityComponent variant="specific">
                {isEditing ? (
                    <input
                        autoFocus
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onBlur={handleBlur}
                        onKeyDown={handleKeyDown}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-transparent border-none outline-none text-white font-mono text-lg w-full text-center font-semibold placeholder:text-white/50"
                        style={{ width: `${Math.max(name.length, 1)}ch`, minWidth: '40px' }}
                    />
                ) : (
                    <span 
                        className="font-semibold cursor-text" 
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsEditing(true);
                        }}
                    >
                        {obj.node.name}
                    </span>
                )}
            </EntityComponent>
        </div>
    );
}

export default function EntitiesTab({ entities }: Props) {
    const { state, editor } = useEditor();
    const control = useControl();
    const [editingEntityId, setEditingEntityId] = useState<string | null>(null);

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
                        <Button size="sm" variant="outline" onClick={createEntity}>
                            <Plus className="w-4 h-4 mr-1" />
                            New Entity
                        </Button>
                    </div>
                </div>
                <ScrollArea className="flex-1">
                    <div className="p-4 space-y-3">
                        {entities.length === 0 ? (
                            <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                                No entities yet. Add an Entity basis node to populate this list.
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3">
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
                                            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-3 shadow-xs"
                                        >
                                            <div className="flex items-center gap-3">
                                                {/* Left side: Draggable template */}
                                                <div className="shrink-0">
                                                    <EditableEntityLabel obj={obj} dragValue={dragValue} />
                                                </div>

                                                {/* Right side: Image preview square */}
                                                <div className="flex-1 flex justify-end">
                                                    <button
                                                        onClick={() => setEditingEntityId(obj.id)}
                                                        className="p-2 rounded-sm bg-white border border-slate-200 dark:border-slate-700 hover:border-m-accent transition-colors"
                                                        title={`Edit ${obj.node.name} image`}
                                                    >
                                                        {imageUrl ? (
                                                            // eslint-disable-next-line @next/next/no-img-element
                                                            <img
                                                                src={imageUrl}
                                                                alt={obj.node.name}
                                                                className="w-16 h-16 object-contain"
                                                                crossOrigin="anonymous"
                                                            />
                                                        ) : (
                                                            <div className="w-16 h-16 flex items-center justify-center text-slate-400 text-xs text-center">
                                                                No image
                                                            </div>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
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





