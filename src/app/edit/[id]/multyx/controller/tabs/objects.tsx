"use client";

import { Plus } from "lucide-react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Button } from "~/app/components/ui/button";
import type { Value, WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import { useControl } from "../reducer";
import { randomUUID } from "@edit/utils";
import { ObjectTemplateComponent } from "../../graphview/components/parameters/object";
import { MULTYX_VALUE_MIME } from "../../graphview/components/parameters/valuedrop";

type ObjectNode = WorkspaceNode<"object">;

type Props = {
    objects: ObjectNode[];
    activeSubcategoryId?: string;
};

export default function ObjectsTab({ objects, activeSubcategoryId }: Props) {
    const { editor } = useEditor();
    const control = useControl();
    const selected = objects.find((o) => o.id === activeSubcategoryId);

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
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Objects</div>
                        <div className="text-sm text-slate-700 dark:text-slate-300">
                            Structured objects with lifecycle and methods.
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
                    ) : selected ? (
                        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-3 shadow-xs space-y-2">
                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {selected.node.name}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                                <span className="opacity-80">Template parameter:</span>
                                <span
                                    className="inline-flex cursor-grab active:cursor-grabbing"
                                    draggable
                                    onDragStart={(e) => {
                                        const expr: Value<"object"> = {
                                            nodeType: "value",
                                            isLiteral: true,
                                            type: "object",
                                            value: selected.id,
                                        };
                                        e.dataTransfer.effectAllowed = "copy";
                                        e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(expr));
                                        e.dataTransfer.setData("text/plain", JSON.stringify(expr));
                                    }}
                                    onPointerDown={(e) => e.stopPropagation()}
                                >
                                    <ObjectTemplateComponent label={selected.node.name} variant="specific" />
                                </span>
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                                Fields: {selected.node.fields?.length ?? 0}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                                Methods: {Object.keys(selected.node.methods ?? {}).length}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                                Display: {selected.node.display?.type ?? "shape"}
                            </div>
                        </div>
                    ) : (
                        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 shadow-xs text-xs text-slate-500">
                            Choose an object subcategory on the left.
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}

