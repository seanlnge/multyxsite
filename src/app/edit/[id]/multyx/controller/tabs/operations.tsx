"use client";

import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Input } from "~/app/components/ui/input";
import { Search, X } from "lucide-react";
import { OperationVariants, ListValueOperationVariants, type Value, type ParameterType, type ListValue, type Parameter, type OperationVariant, type ValueType } from "@edit/reducer/types";
import { BooleanValueComponent } from "@edit/graphview/components/parameters/booleans";
import { NumberValueComponent } from "@edit/graphview/components/parameters/numbers";
import { StringValueComponent } from "@edit/graphview/components/parameters/strings";
import { VectorValueComponent } from "@edit/graphview/components/parameters/vector";
import { MULTYX_VALUE_MIME, type DraggedExpression, useValueDrop } from "@edit/graphview/components/parameters/valuedrop";
import { useControl } from "../reducer";
import { useEditor } from "@edit/reducer/provider";
import { ListValueComponent } from "@edit/graphview/components/parameters/list";
import { createParameterDefault } from "@edit/workflow/utils";
import { randomLiteralForValueType } from "@edit/utils";
import { parseQueryToValue } from "./parser";
import { ParameterComponent } from "@edit/graphview/components/parameters/parameter";
import React from "react";

type Props = {
    activeSubcategoryId?: string;
};

const subcategoryInfo: Record<string, { label: string; description: string }> = {
    boolean: { label: "Booleans", description: "True/false flags to branch your workflow." },
    number: { label: "Numbers", description: "Numeric values for counters, timers, and scoring." },
    string: { label: "Strings", description: "Text values for labels, messages, and metadata." },
    list: { label: "Lists", description: "Collections you can iterate or search through." },
    vector: { label: "Vectors", description: "2D coordinates for positions and movements." },
};

const valueComponents = {
    boolean: BooleanValueComponent as React.ComponentType<{ value: Value<"boolean">; size?: "sm" | "md" }>,
    number: NumberValueComponent as React.ComponentType<{ value: Value<"number">; size?: "sm" | "md" }>,
    string: StringValueComponent as React.ComponentType<{ value: Value<"string">; size?: "sm" | "md" }>,
    vector: VectorValueComponent as React.ComponentType<{ value: Value<"vector">; size?: "sm" | "md" }>,
    list: ListValueComponent as React.ComponentType<{ value: ListValue; size?: "sm" | "md" }>,
} as unknown as { [K in ValueType | "list"]: React.ComponentType<{ value: K extends "list" ? ListValue : K extends ValueType ? Value<K> : never; size?: "sm" | "md" }> };

function titleizeOperationName(operation: string) {
    const spaced = operation.replace(/([a-z])([A-Z])/g, "$1 $2");
    return spaced.slice(0, 1).toUpperCase() + spaced.slice(1);
}

function createLiteral(type: string): Value | ListValue {
    if (type === "list") return { nodeType: "list", isLiteral: true, itemType: "any", values: [] };
    return randomLiteralForValueType(type);
}

function previewParameters(operation: string, subcategory: string): Parameter[] {
    let variant: OperationVariant | undefined;

    if (subcategory === "list") {
        variant = ListValueOperationVariants[operation as keyof typeof ListValueOperationVariants];
    } else {
        variant = OperationVariants[subcategory as ValueType]?.find(v => v.operation === operation);
    }

    if (!variant) return [];

    return variant.parameters.map((genericIndex) => {
        const genericDef = variant.generics[genericIndex];
        if (!genericDef || genericDef.length === 0) return createParameterDefault("any");

        const firstOption = genericDef[0]!;

        // Simple preview resolution for generics
        const resolvePreviewType = (genDef: ParameterType | number[]): ParameterType => {
            if (typeof genDef === "string" || (typeof genDef === "object" && genDef !== null && "nodeType" in genDef)) {
                return genDef;
            }
            if (Array.isArray(genDef) && genDef.length > 0) {
                const depIndex = genDef[0];
                if (typeof depIndex === "number") {
                    const depDef = variant.generics[depIndex];
                    if (depDef && depDef.length > 0) {
                        const base = resolvePreviewType(depDef[0]!);
                        let result = base;
                        // Wrap in lists based on depth (e.g. [[0]] is list of generic 0)
                        for (let i = 1; i < genDef.length; i++) {
                            result = { nodeType: "list", itemType: result } as ParameterType;
                        }
                        return result;
                    }
                }
            }
            return "any";
        };

        return createParameterDefault(resolvePreviewType(firstOption));
    });
}

export default function ValuesTab({ activeSubcategoryId }: Props) {
    const { state: controlState, selectSubcategory } = useControl();
    const { state: editorState } = useEditor();
    const [searchQuery, setSearchQuery] = React.useState("");
    
    // Dynamic subcategories from OperationVariants + list
    const subcategories = [
        ...Object.keys(OperationVariants).filter(k => OperationVariants[k as ValueType].length > 0),
        "list"
    ];

    const sub = activeSubcategoryId && subcategories.includes(activeSubcategoryId) 
        ? activeSubcategoryId 
        : subcategories[0] ?? "boolean";
        
    const info = subcategoryInfo[sub] ?? { label: titleizeOperationName(sub), description: "" };
    const title = info.label;
    const description = info.description;

    const valuesCategory = controlState.categories.find(c => c.id === "values");
    
    const filteredOperations = React.useMemo(() => {
        const query = searchQuery.toLowerCase();
        
        const allOps: { op: OperationVariant, cat: string; dragValue: Value | ListValue; dragPayload: DraggedExpression }[] = [];
        
        const processOp = (op: OperationVariant, cat: string) => {
            const valueType = cat === "list" 
                ? ({ itemType: "any", nodeType: "list" } as ParameterType)
                : (cat as ParameterType);

            let dragValue: Value | ListValue | null = null;
            if (cat === "list" && valueType && typeof valueType === "object" && "nodeType" in valueType) {
                dragValue = {
                    nodeType: "list",
                    isLiteral: false,
                    itemType: valueType.itemType ?? "any",
                    operation: op.operation,
                    parameters: previewParameters(op.operation, cat),
                } as ListValue;
            } else if (valueType && typeof valueType === "string") {
                dragValue = {
                    nodeType: "value",
                    isLiteral: false,
                    type: valueType,
                    operation: op.operation,
                    parameters: previewParameters(op.operation, cat),
                } as Value;
            }

            if (dragValue) {
                allOps.push({ 
                    op, 
                    cat, 
                    dragValue, 
                    dragPayload: { expr: dragValue, mode: "copy" } 
                });
            }
        };

        Object.keys(OperationVariants).forEach(cat => {
            OperationVariants[cat as ValueType].forEach(op => processOp(op, cat));
        });
        Object.values(ListValueOperationVariants).forEach(op => processOp(op, "list"));

        return allOps.filter(({ op, cat }) => {
            const opName = titleizeOperationName(op.operation).toLowerCase();
            const desc = op.description.toLowerCase();
            const visibleText = op.visibleString
                .map(s => (typeof s === "string" ? s : ""))
                .join(" ")
                .toLowerCase();

            const matchesSearch = searchQuery === "" || opName.includes(query) || desc.includes(query) || visibleText.includes(query);

            if (searchQuery !== "") {
                return matchesSearch;
            }

            return cat === sub;
        });
    }, [searchQuery, sub]);

    const builtOperation = React.useMemo(() => {
        if (searchQuery && filteredOperations.length === 0) {
            return parseQueryToValue(searchQuery, editorState);
        }
        return null;
    }, [searchQuery, filteredOperations, editorState]);

    const literalInfo = React.useMemo(() => {
        if (searchQuery) return null;
        const literalValue = createLiteral(sub);
        const LiteralComponent = valueComponents[sub as keyof typeof valueComponents];
        const literalPayload: DraggedExpression | null = literalValue ? { expr: literalValue, mode: "copy" } : null;
        return { literalValue, LiteralComponent, literalPayload };
    }, [sub, searchQuery]);
        
    const { setDragged } = useValueDrop();

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Operations</div>
                <div className="relative mt-3">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Search operations..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-9 pl-9 pr-8 text-sm bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            className="absolute right-2 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>
                <div className="mt-2 flex flex-row flex-wrap justify-start gap-2">
                    {subcategories.map(catId => {
                        const subcat = valuesCategory?.subcategories?.find(s => s.id === catId);
                        const color = subcat?.color ?? "bg-slate-200";
                        const active = sub === catId;

                        return (
                            <button
                                key={catId}
                                className={`rounded-md border px-2 py-0.5 text-xs transition ${
                                    active
                                        ? `${color} border-black/20 text-white shadow-sm`
                                        : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                                }`}
                                onClick={() => {
                                    selectSubcategory(catId);
                                    setSearchQuery("");
                                }}
                            >
                                {subcategoryInfo[catId]?.label ?? titleizeOperationName(catId)}
                            </button>
                        );
                    })}
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-3">
                    <div className="text-sm text-slate-700 dark:text-slate-300">
                        {searchQuery ? `Searching for "${searchQuery}"` : description}
                    </div>
                    
                    {/* Literal value at the top, only if not searching or if category matches */}
                    {literalInfo && literalInfo.literalValue && literalInfo.literalPayload && literalInfo.LiteralComponent && (
                        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                            <div className="p-3">
                                <div
                                    className="inline-flex cursor-grab active:cursor-grabbing select-none"
                                    draggable={true}
                                    onDragStart={(e) => {
                                        e.dataTransfer.effectAllowed = "copy";
                                        e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(literalInfo.literalValue));
                                        e.dataTransfer.setData("text/plain", JSON.stringify(literalInfo.literalValue));
                                        setDragged(literalInfo.literalPayload!);
                                    }}
                                    onDragEnd={() => setDragged(null)}
                                >
                                    {/* @ts-expect-error - IDK WHAT THE FUCK TO DO BRU */}
                                    <literalInfo.LiteralComponent value={literalInfo.literalValue} size="sm" />
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {filteredOperations.length === 0 ? (
                        searchQuery && builtOperation ? (
                            <div className="grid gap-2">
                                <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                                    <div className="p-3">
                                        <div
                                            className="inline-flex cursor-grab active:cursor-grabbing select-none"
                                            draggable={true}
                                            onDragStart={(e) => {
                                                const dragPayload: DraggedExpression = { expr: builtOperation, mode: "copy" };
                                                e.dataTransfer.effectAllowed = "copy";
                                                e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(builtOperation));
                                                // Fallback for some browsers / tooling.
                                                e.dataTransfer.setData("text/plain", JSON.stringify(builtOperation));
                                                setDragged(dragPayload);
                                            }}
                                            onDragEnd={() => setDragged(null)}
                                        >
                                            <ParameterComponent value={builtOperation} types={["any"]} inUse={true} size="sm" />
                                        </div>
                                    </div>
                                </div>
                                <div className="text-[10px] text-slate-500 italic px-1">Built operation from your query</div>
                            </div>
                        ) : (
                            <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                                {searchQuery ? `Could not build operation from your query` : `No ${title.toLowerCase()} operations are available yet.`}
                            </div>
                        )
                    ) : (
                        <div className="grid gap-2">
                            {filteredOperations.map(({ op, cat, dragValue, dragPayload }) => {
                                const ValueComponent = valueComponents[cat as keyof typeof valueComponents];

                                return (
                                    <div
                                        key={`${cat}-${op.operation}`}
                                        className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden"
                                    >
                                        <div className="p-3">
                                            {ValueComponent && dragValue && dragPayload ? (
                                                <div
                                                    className="inline-flex cursor-grab active:cursor-grabbing select-none"
                                                    draggable={true}
                                                    onDragStart={(e) => {
                                                        e.dataTransfer.effectAllowed = "copy";
                                                        e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(dragValue));
                                                        // Fallback for some browsers / tooling.
                                                        e.dataTransfer.setData("text/plain", JSON.stringify(dragValue));
                                                        setDragged(dragPayload);
                                                    }}
                                                    onDragEnd={() => setDragged(null)}
                                                >
                                                    {/* @ts-expect-error - IDK WHAT THE FUCK TO DO BRU */}
                                                    <ValueComponent value={dragValue} size="sm" />
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}

