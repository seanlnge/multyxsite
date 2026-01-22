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
import type { WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";
import { useControl } from "../reducer";
import { randomUUID } from "@edit/utils";
import { UiEditorDialog } from "./uiEditor";

type UiNode = WorkspaceNode<"ui">;

type Props = {
    uiElements: UiNode[];
};

type UiPreview = {
    type: "text" | "box" | "button";
    text: string;
    fontFamily: string;
    fontSize: number;
    color: string;
    backgroundColor: string;
    width: number;
    height: number;
    borderRadius: number;
    padding: number;
};

const DEFAULT_UI: UiPreview = {
    type: "text",
    text: "Text",
    fontFamily: "Inter",
    fontSize: 24,
    color: "#ffffff",
    backgroundColor: "#1e293b",
    width: 240,
    height: 80,
    borderRadius: 8,
    padding: 8,
};

function normalizeUi(node: UiNode["node"]): UiPreview {
    return {
        type: node.type ?? DEFAULT_UI.type,
        text: node.text ?? DEFAULT_UI.text,
        fontFamily: node.fontFamily ?? DEFAULT_UI.fontFamily,
        fontSize: node.fontSize ?? DEFAULT_UI.fontSize,
        color: node.color ?? DEFAULT_UI.color,
        backgroundColor: node.backgroundColor ?? DEFAULT_UI.backgroundColor,
        width: node.width ?? DEFAULT_UI.width,
        height: node.height ?? DEFAULT_UI.height,
        borderRadius: node.borderRadius ?? DEFAULT_UI.borderRadius,
        padding: node.padding ?? DEFAULT_UI.padding,
    };
}

function EditableUiLabel({
    obj,
    isEditing,
    setIsEditing,
}: {
    obj: UiNode;
    isEditing: boolean;
    setIsEditing: (val: boolean) => void;
}) {
    const { editor } = useEditor();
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
        <div className="inline-flex select-none max-w-full">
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
                    className="font-medium text-sm font-header text-slate-900 dark:text-slate-100 cursor-text truncate max-w-[150px] hover:text-blue-500 transition-colors"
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

export default function UiTab({ uiElements }: Props) {
    const { editor } = useEditor();
    const control = useControl();
    const [editingUiId, setEditingUiId] = useState<string | null>(null);
    const [renamingUiId, setRenamingUiId] = useState<string | null>(null);

    const editingUi = useMemo(() => {
        return editingUiId ? uiElements.find((o) => o.id === editingUiId) : null;
    }, [editingUiId, uiElements]);

    const createUiElement = () => {
        const base = "UI Element";
        const taken = new Set(uiElements.map((o) => o.node.name));
        let name = base;
        let i = 2;
        while (taken.has(name)) {
            name = `${base} ${i}`;
            i += 1;
        }

        const nodeId = randomUUID();
        editor.createBasisNode("ui", name, nodeId);
        control.selectSubcategory(nodeId);
    };

    return (
        <>
            <div className="h-full flex flex-col">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">UI</div>
                            <div className="text-sm text-slate-700 dark:text-slate-300">
                                UI elements that appear on the game screen.
                            </div>
                        </div>
                    </div>
                </div>
                <ScrollArea className="flex-1">
                    <div className="p-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {uiElements.map((obj) => {
                                const ui = normalizeUi(obj.node);
                                const previewStyle = {
                                    fontFamily: ui.fontFamily,
                                    fontSize: `${ui.fontSize}px`,
                                    color: ui.color,
                                    backgroundColor: ui.type === "text" ? "transparent" : ui.backgroundColor,
                                    width: `${ui.width}px`,
                                    height: `${ui.height}px`,
                                    borderRadius: `${ui.borderRadius}px`,
                                    padding: `${ui.padding}px`,
                                };

                                return (
                                    <div
                                        key={obj.id}
                                        className="flex flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-shadow h-[220px]"
                                        onClick={() => setEditingUiId(obj.id)}
                                    >
                                        <div className="flex items-start justify-between p-3 gap-2">
                                            <div className="min-w-0">
                                                <EditableUiLabel
                                                    obj={obj}
                                                    isEditing={renamingUiId === obj.id}
                                                    setIsEditing={(val) => setRenamingUiId(val ? obj.id : null)}
                                                />
                                                <div className="text-xs text-slate-500 mt-1">{ui.type}</div>
                                            </div>
                                            <div className="flex items-center gap-0.5 shrink-0">
                                                <Button
                                                    size="icon"
                                                    className="h-8 w-8 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 transition-colors"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setEditingUiId(obj.id);
                                                    }}
                                                    title="Edit UI"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            size="icon"
                                                            className="h-8 w-8 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 transition-colors"
                                                            onClick={(e) => e.stopPropagation()}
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

                                        <div className="flex-1 flex items-center justify-center p-4 pt-0 overflow-hidden">
                                            <div
                                                className={`flex items-center justify-center ${ui.type === "button" ? "border border-slate-400/50" : ""}`}
                                                style={previewStyle}
                                            >
                                                {(ui.type === "text" || ui.type === "button") && ui.text}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}

                            <button
                                onClick={createUiElement}
                                className="flex flex-col items-center justify-center p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-blue-50/50 dark:bg-blue-950/20 hover:bg-blue-100 dark:hover:bg-blue-950/30 transition-all group min-h-[220px]"
                            >
                                <Plus className="w-10 h-10 text-blue-400 mb-3 group-hover:scale-110 transition-transform" />
                                <span className="text-sm font-medium text-blue-600 dark:text-blue-300">Create new UI element</span>
                            </button>
                        </div>
                    </div>
                </ScrollArea>
            </div>

            {editingUi && (
                <UiEditorDialog
                    uiElement={editingUi}
                    isOpen={!!editingUiId}
                    onClose={() => setEditingUiId(null)}
                />
            )}
        </>
    );
}
