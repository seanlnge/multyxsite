"use client";

import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/app/components/ui/dialog";
import { Input } from "~/app/components/ui/input";
import { Button } from "~/app/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import type { WorkspaceNode } from "../../reducer/types";
import { useEditor } from "../../reducer/provider";

type UiNode = WorkspaceNode<"ui">;
type UiElementType = "text" | "box" | "button";

type UiDraft = {
    type: UiElementType;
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

type Props = {
    uiElement: UiNode;
    isOpen: boolean;
    onClose: () => void;
};

const DEFAULT_UI: UiDraft = {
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

const UI_TYPES: UiElementType[] = ["text", "box", "button"];
const FONT_FAMILIES = [
    "Inter",
    "Arial",
    "Helvetica",
    "Verdana",
    "Tahoma",
    "Trebuchet MS",
    "Times New Roman",
    "Georgia",
    "Courier New",
];

function normalizeUi(node: UiNode["node"]): UiDraft {
    return {
        type: (node.type ?? DEFAULT_UI.type) as UiElementType,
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

function NumberInput({
    label,
    value,
    onChange,
    min,
}: {
    label: string;
    value: number;
    onChange: (value: number) => void;
    min?: number;
}) {
    return (
        <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{label}</label>
            <Input
                type="number"
                value={Number.isFinite(value) ? value : 0}
                min={min}
                onChange={(e) => onChange(Number(e.target.value))}
                className="bg-white dark:bg-slate-900"
            />
        </div>
    );
}

function ColorInput({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{label}</label>
            <div className="flex items-center gap-3">
                <div className="relative h-9 w-9 rounded border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <input
                        type="color"
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                    <div className="absolute inset-0" style={{ backgroundColor: value }} />
                </div>
                <Input value={value} onChange={(e) => onChange(e.target.value)} className="bg-white dark:bg-slate-900" />
            </div>
        </div>
    );
}

export function UiEditorDialog({ uiElement, isOpen, onClose }: Props) {
    const { editor } = useEditor();
    const [draft, setDraft] = useState<UiDraft>(() => normalizeUi(uiElement.node));

    useEffect(() => {
        if (!isOpen) return;
        setDraft(normalizeUi(uiElement.node));
    }, [uiElement, isOpen]);

    const previewStyle = useMemo(() => {
        return {
            fontFamily: draft.fontFamily,
            fontSize: `${draft.fontSize}px`,
            color: draft.color,
            backgroundColor: draft.type === "text" ? "transparent" : draft.backgroundColor,
            width: `${draft.width}px`,
            height: `${draft.height}px`,
            borderRadius: `${draft.borderRadius}px`,
            padding: `${draft.padding}px`,
            textAlign: "center" as const,
        };
    }, [draft]);

    const handleSave = () => {
        editor.updateNode(uiElement.id, {
            node: {
                type: draft.type,
                text: draft.text,
                fontFamily: draft.fontFamily,
                fontSize: draft.fontSize,
                color: draft.color,
                backgroundColor: draft.backgroundColor,
                width: draft.width,
                height: draft.height,
                borderRadius: draft.borderRadius,
                padding: draft.padding,
            },
        });
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-[720px] bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800">
                <DialogHeader>
                    <DialogTitle>Edit UI Element</DialogTitle>
                </DialogHeader>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_260px] gap-6">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Type</label>
                            <Select value={draft.type} onValueChange={(value) => setDraft((prev) => ({ ...prev, type: value as UiElementType }))}>
                                <SelectTrigger className="bg-white dark:bg-slate-900">
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                                    {UI_TYPES.map((type) => (
                                        <SelectItem key={type} value={type} className="text-slate-900 dark:text-slate-100">
                                            {type}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {draft.type !== "box" && (
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Text</label>
                                <Input
                                    value={draft.text}
                                    onChange={(e) => setDraft((prev) => ({ ...prev, text: e.target.value }))}
                                    placeholder="UI text"
                                    className="bg-white dark:bg-slate-900"
                                />
                            </div>
                        )}

                        {draft.type !== "box" && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Font Family</label>
                                    <Select
                                        value={draft.fontFamily}
                                        onValueChange={(value) => setDraft((prev) => ({ ...prev, fontFamily: value }))}
                                    >
                                        <SelectTrigger className="bg-white dark:bg-slate-900">
                                            <SelectValue placeholder="Select font" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                                            {FONT_FAMILIES.map((font) => (
                                                <SelectItem key={font} value={font} className="text-slate-900 dark:text-slate-100">
                                                    {font}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <NumberInput
                                    label="Font Size"
                                    value={draft.fontSize}
                                    min={1}
                                    onChange={(value) => setDraft((prev) => ({ ...prev, fontSize: value }))}
                                />
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {draft.type !== "box" && (
                                <ColorInput
                                    label="Text Color"
                                    value={draft.color}
                                    onChange={(value) => setDraft((prev) => ({ ...prev, color: value }))}
                                />
                            )}
                            {draft.type !== "text" && (
                                <ColorInput
                                    label="Background"
                                    value={draft.backgroundColor}
                                    onChange={(value) => setDraft((prev) => ({ ...prev, backgroundColor: value }))}
                                />
                            )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <NumberInput
                                label="Width"
                                value={draft.width}
                                min={0}
                                onChange={(value) => setDraft((prev) => ({ ...prev, width: value }))}
                            />
                            <NumberInput
                                label="Height"
                                value={draft.height}
                                min={0}
                                onChange={(value) => setDraft((prev) => ({ ...prev, height: value }))}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <NumberInput
                                label="Border Radius"
                                value={draft.borderRadius}
                                min={0}
                                onChange={(value) => setDraft((prev) => ({ ...prev, borderRadius: value }))}
                            />
                            <NumberInput
                                label="Padding"
                                value={draft.padding}
                                min={0}
                                onChange={(value) => setDraft((prev) => ({ ...prev, padding: value }))}
                            />
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Preview</div>
                        <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
                            <div
                                className={`flex items-center justify-center text-center ${draft.type === "button" ? "border border-slate-400/50 dark:border-slate-600/60" : ""}`}
                                style={previewStyle}
                            >
                                {(draft.type === "text" || draft.type === "button") && draft.text}
                            </div>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            This preview only reflects the UI element styling fields.
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={onClose} className="text-slate-700 dark:text-slate-300">
                        Cancel
                    </Button>
                    <Button onClick={handleSave}>Save</Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
