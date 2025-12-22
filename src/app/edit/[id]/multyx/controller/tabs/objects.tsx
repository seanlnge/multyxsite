"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Button } from "~/app/components/ui/button";
import type { Value, WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import { useControl } from "../reducer";
import { randomUUID } from "@edit/utils";
import { ObjectTemplateComponent } from "../../graphview/components/parameters/object";
import { MULTYX_VALUE_MIME, useValueDrop } from "../../graphview/components/parameters/valuedrop";
import { ObjectEditorDialog } from "./objectEditor";

type ObjectNode = WorkspaceNode<"object">;

type Props = {
    objects: ObjectNode[];
    activeSubcategoryId?: string;
};

export default function ObjectsTab({ objects, activeSubcategoryId }: Props) {
    const { state, editor } = useEditor();
    const { setDragged } = useValueDrop();
    const control = useControl();
    const [editingObjectId, setEditingObjectId] = useState<string | null>(null);

    const editingObject = useMemo(() => {
        return editingObjectId ? objects.find(o => o.id === editingObjectId) : null;
    }, [editingObjectId, objects]);

    const createObject = () => {
        const base = "Object";
        const taken = new Set(objects.map((o) => o.node.name));
        let name = base;
        let i = 2;
        while (taken.has(name)) {
            name = `${base} ${i}`;
            i += 1;
        }

        const nodeId = randomUUID();
        editor.createBasisNode("object", name, nodeId);
        control.selectSubcategory(nodeId);
    };

    return (
        <>
            <div className="h-full flex flex-col">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Objects</div>
                            <div className="text-sm text-slate-700 dark:text-slate-300">
                                Visual objects that appear in your game.
                            </div>
                        </div>
                        <Button size="sm" variant="outline" onClick={createObject}>
                            <Plus className="w-4 h-4 mr-1" />
                            New Object
                        </Button>
                    </div>
                </div>
                <ScrollArea className="flex-1">
                    <div className="p-4 space-y-3">
                        {objects.length === 0 ? (
                            <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                                No objects yet. Add an Object basis node to populate this list.
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3">
                                {objects.map((obj) => {
                                    const dragValue: Value<"object"> = {
                                        nodeType: "value",
                                        isLiteral: true,
                                        type: "object",
                                        value: obj.id,
                                    };

                                    const imageUrl = state.objectImageRefs[obj.id]?.src;

                                    return (
                                        <div
                                            key={obj.id}
                                            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-3 shadow-xs"
                                        >
                                            <div className="flex items-center gap-3">
                                                {/* Left side: Draggable template */}
                                                <div className="shrink-0">
                                                    <div
                                                        className="inline-flex cursor-grab active:cursor-grabbing select-none"
                                                        draggable={true}
                                                        onDragStart={(e) => {
                                                            e.dataTransfer.effectAllowed = "copy";
                                                            e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(dragValue));
                                                            e.dataTransfer.setData("text/plain", JSON.stringify(dragValue));
                                                            setDragged({ expr: dragValue, mode: "copy" });
                                                        }}
                                                        onDragEnd={() => setDragged(null)}
                                                    >
                                                        <ObjectTemplateComponent label={obj.node.name} variant="specific" />
                                                    </div>
                                                </div>

                                                {/* Right side: Image preview square */}
                                                <div className="flex-1 flex justify-end">
                                                    <button
                                                        onClick={() => setEditingObjectId(obj.id)}
                                                        className="p-2 rounded-sm bg-white border border-slate-200 dark:border-slate-700 hover:border-m-accent transition-colors"
                                                        title={`Edit ${obj.node.name} image`}
                                                    >
                                                        {imageUrl ? (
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

            {editingObject && (
                <ObjectEditorDialog
                    object={editingObject}
                    isOpen={!!editingObjectId}
                    onClose={() => setEditingObjectId(null)}
                />
            )}
        </>
    );
}





