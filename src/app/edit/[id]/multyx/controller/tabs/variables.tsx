"use client";

import { useMemo, useState, useEffect } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Button } from "~/app/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import type { Value, WorkspaceNode, ValueType } from "../../reducer/types";
import { ValueType as ValueTypeList } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import { useControl } from "../reducer";
import { randomUUID } from "@edit/utils";
import { MULTYX_VALUE_MIME, useValueDrop } from "../../graphview/components/parameters/valuedrop";
import { TypeBadge } from "../../graphview/components/parameters/fields";

type VariableNode = WorkspaceNode<"variable">;

function EditableVariableLabel({ obj, dragValue }: { obj: VariableNode; dragValue: Value<any> }) {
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

    const dragData = {
        nodeType: "variable",
        ownerNodeId: obj.id,
        variableId: "",
        isSpawn: false,
        isLiteral: false,
    };

    const label = isEditing ? (
        <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            onClick={(e) => e.stopPropagation()}
            className="bg-transparent border-none outline-none text-white font-mono text-sm w-full text-center font-semibold placeholder:text-white/50"
            style={{ width: `${Math.max(name.length, 1)}ch`, minWidth: '40px' }}
        />
    ) : (
        <span 
            className="font-mono text-sm font-semibold text-white cursor-text" 
            onClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
            }}
        >
            {obj.node.name}
        </span>
    );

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
                e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(dragData));
                e.dataTransfer.setData("text/plain", JSON.stringify(dragData));
                setDragged({ expr: dragData as any, mode: "copy" });
            }}
            onDragEnd={() => setDragged(null)}
        >
            <TypeBadge type={obj.node.type} label={label} />
        </div>
    );
}

export default function VariablesTab() {
    const { state, editor } = useEditor();
    const control = useControl();
    const variables = useMemo(() => 
        Object.values(state.nodes).filter((n): n is VariableNode => n?.nodeType === "variable"), 
        [state.nodes]
    );

    const createVariable = () => {
        const base = "variable";
        const taken = new Set(variables.map((v) => v.node.name));
        let name = base;
        let i = 1;
        while (taken.has(name)) {
            name = `${base}${i}`;
            i += 1;
        }

        const nodeId = randomUUID();
        editor.createBasisNode("variable", name, nodeId);
        control.selectSubcategory(nodeId);
    };

    const deleteVariable = (id: string) => {
        editor.deleteNode(id);
    };

    const updateType = (id: string, type: ValueType) => {
        editor.updateNode(id, { node: { type } });
    };

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Global Variables</div>
                        <div className="text-sm text-slate-700 dark:text-slate-300">
                            Variables accessible from any workflow.
                        </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={createVariable}>
                        <Plus className="w-4 h-4 mr-1" />
                        New Global
                    </Button>
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-3">
                    {variables.length === 0 ? (
                        <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                            No global variables yet. Add one to store game state.
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {variables.map((v) => (
                                <div
                                    key={v.id}
                                    className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-3 shadow-xs"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <EditableVariableLabel obj={v} dragValue={{ nodeType: "value", isLiteral: true, type: v.node.type, value: v.id } as any} />
                                            <Select
                                                value={v.node.type}
                                                onValueChange={(val) => updateType(v.id, val as ValueType)}
                                            >
                                                <SelectTrigger className="h-8 w-32 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {ValueTypeList.map((t) => (
                                                        <SelectItem key={t} value={t} className="text-xs">
                                                            {t}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-slate-400 hover:text-red-500"
                                            onClick={() => deleteVariable(v.id)}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}
