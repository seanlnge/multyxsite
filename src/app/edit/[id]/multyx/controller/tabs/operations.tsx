"use client";

import { ScrollArea } from "~/app/components/ui/scroll-area";
import { OperationVariants, ListValueOperationVariants, type Value, ParameterType, ListValue, type Parameter } from "@edit/reducer/types";
import { BooleanValueComponent } from "@edit/graphview/components/parameters/booleans";
import { NumberValueComponent } from "@edit/graphview/components/parameters/numbers";
import { StringValueComponent } from "@edit/graphview/components/parameters/strings";
import { MULTYX_VALUE_MIME, type DraggedExpression, useValueDrop } from "@edit/graphview/components/parameters/valuedrop";
import { useControl } from "../reducer";
import { ListValueComponent } from "@edit/graphview/components/parameters/list";

type Props = {
    activeSubcategoryId?: string;
};

const descriptions: Record<string, string> = {
    booleans: "True/false flags to branch your workflow.",
    numbers: "Numeric values for counters, timers, and scoring.",
    strings: "Text values for labels, messages, and metadata.",
    lists: "Collections you can iterate or search through.",
};

type OperationItem = {
    operation: string;
    description: string;
};

const operationsBySubcategory: Record<string, readonly OperationItem[]> = {
    booleans: OperationVariants.boolean,
    numbers: OperationVariants.number,
    strings: OperationVariants.string,
    lists: Object.values(ListValueOperationVariants),
};

const valueTypeBySubcategory: Record<string, ParameterType | undefined> = {
    booleans: "boolean",
    numbers: "number",
    strings: "string",
    lists: { itemType: "any", nodeType: "list" },
};

const valueComponentBySubcategory: Record<
    string,
    ((props: { value: Value | ListValue }) => React.ReactNode) | undefined
> = {
    booleans: BooleanValueComponent as (props: { value: Value | ListValue }) => React.ReactNode,
    numbers: NumberValueComponent as (props: { value: Value | ListValue }) => React.ReactNode,
    strings: StringValueComponent as (props: { value: Value | ListValue }) => React.ReactNode,
    lists: ListValueComponent as (props: { value: Value | ListValue }) => React.ReactNode,
};

function titleizeOperationName(operation: string) {
    const spaced = operation.replace(/([a-z])([A-Z])/g, "$1 $2");
    return spaced.slice(0, 1).toUpperCase() + spaced.slice(1);
}

function literalBoolean(value: boolean): Value<"boolean"> {
    return { nodeType: "value", isLiteral: true, type: "boolean", value };
}

function literalNumber(value: number): Value<"number"> {
    return { nodeType: "value", isLiteral: true, type: "number", value };
}

function literalString(value: string): Value<"string"> {
    return { nodeType: "value", isLiteral: true, type: "string", value };
}

function literalList(itemType: ParameterType = "any"): ListValue {
    return { nodeType: "list", isLiteral: true, itemType, values: [] };
}

function previewParameters(operation: string, subcategory: string): Parameter[] {
    if (subcategory === "lists") {
        switch (operation) {
            case "concat":
                return [literalList("any"), literalList("any")];
            case "slice":
                return [literalList("any"), literalNumber(0), literalNumber(1)];
            default:
                return [];
        }
    }
    
    switch (operation) {
        case "and":
            return [literalBoolean(true), literalBoolean(false)];
        case "or":
            return [literalBoolean(false), literalBoolean(true)];
        case "not":
            return [literalBoolean(true)];
        case "equals":
            return [literalNumber(1), literalNumber(2)];
        case "greaterThan":
            return [literalNumber(10), literalNumber(3)];
        case "lessThan":
            return [literalNumber(2), literalNumber(9)];
        case "toBoolean":
            return [literalNumber(1)];
        case "add":
            return [literalNumber(2), literalNumber(3)];
        case "subtract":
            return [literalNumber(10), literalNumber(5)];
        case "round":
            return [literalNumber(42)];
        case "toNumber":
            return [literalString("42")];
        case "concat":
            return [literalString("hello"), literalString("world")];
        case "substring":
            return [literalString("multyx"), literalNumber(1), literalNumber(4)];
        case "toString":
            return [literalNumber(123)];
        default:
            return [];
    }
}

export default function ValuesTab({ activeSubcategoryId }: Props) {
    const { selectSubcategory } = useControl();
    const sub = activeSubcategoryId ?? "booleans";
    const title = sub[0]?.toUpperCase() + sub.slice(1);
    const operations = operationsBySubcategory[sub] ?? [];
    const ValueComponent = valueComponentBySubcategory[sub];
    const valueType = valueTypeBySubcategory[sub];
    const { setDragged } = useValueDrop();

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Operations</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                    {descriptions[sub] ?? "Manage value blocks for your game."}
                </div>
                <div className="mt-2 flex flex-row justify-start gap-2">
                    <button
                        className={`rounded-md border px-2 py-1 text-xs transition ${
                            sub === "booleans"
                                ? "bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                        }`}
                        onClick={() => selectSubcategory("booleans")}
                    >
                        Booleans
                    </button>
                    <button
                        className={`rounded-md border px-2 py-1 text-xs transition ${
                            sub === "numbers"
                                ? "bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                        }`}
                        onClick={() => selectSubcategory("numbers")}
                    >
                        Numbers
                    </button>
                    <button
                        className={`rounded-md border px-2 py-1 text-xs transition ${
                            sub === "strings"
                                ? "bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                        }`}
                        onClick={() => selectSubcategory("strings")}
                    >
                        Strings
                    </button>
                    <button
                        className={`rounded-md border px-2 py-1 text-xs transition ${
                            sub === "lists"
                                ? "bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                        }`}
                        onClick={() => selectSubcategory("lists")}
                    >
                        Lists
                    </button>
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-3 text-sm text-slate-700 dark:text-slate-200">
                    <div className="font-semibold">{title}</div>
                    
                    {/* Literal value at the top */}
                    {valueType && (() => {
                        let literalValue: Value | ListValue | null = null;
                        if (sub === "booleans") {
                            literalValue = literalBoolean(false);
                        } else if (sub === "numbers") {
                            literalValue = literalNumber(0);
                        } else if (sub === "strings") {
                            literalValue = literalString("");
                        } else if (sub === "lists") {
                            literalValue = literalList("any");
                        }
                        
                        const LiteralComponent = valueComponentBySubcategory[sub];
                        const literalPayload: DraggedExpression | null = literalValue ? { expr: literalValue, mode: "copy" } : null;
                        
                        return literalValue && LiteralComponent && literalPayload ? (
                            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 mb-3">
                                <div className="px-3 pt-3">
                                    <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Literal</div>
                                </div>
                                <div className="p-3 pt-2">
                                    <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/30 px-3 py-3">
                                        <div
                                            className="inline-flex cursor-grab active:cursor-grabbing select-none"
                                            draggable={true}
                                            onDragStart={(e) => {
                                                e.dataTransfer.effectAllowed = "copy";
                                                e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(literalValue));
                                                e.dataTransfer.setData("text/plain", JSON.stringify(literalValue));
                                                setDragged(literalPayload);
                                            }}
                                            onDragEnd={() => setDragged(null)}
                                        >
                                            <LiteralComponent value={literalValue} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : null;
                    })()}
                    
                    {operations.length === 0 ? (
                        <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                            No {title.toLowerCase()} operations are available yet.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {operations.map((op) => {
                                let dragValue: Value | ListValue | null = null;
                                
                                if (sub === "lists" && valueType && typeof valueType === "object" && "nodeType" in valueType) {
                                    // Create ListValue for list operations
                                    dragValue = {
                                        nodeType: "list",
                                        isLiteral: false,
                                        itemType: valueType.itemType ?? "any",
                                        operation: op.operation as never,
                                        parameters: previewParameters(op.operation, sub) as never,
                                    } as ListValue;
                                } else if (valueType && typeof valueType === "string") {
                                    // Create Value for primitive operations
                                    dragValue = {
                                        nodeType: "value",
                                        isLiteral: false,
                                        type: valueType as Value["type"],
                                        operation: op.operation as never,
                                        parameters: previewParameters(op.operation, sub) as never,
                                    } as Value;
                                }
                                
                                const dragPayload: DraggedExpression | null = dragValue ? { expr: dragValue, mode: "copy" } : null;

                                return (
                                    <div
                                        key={op.operation}
                                        className="rounded-md border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40"
                                    >
                                        <div className="px-3 pt-3">
                                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                {titleizeOperationName(op.operation)}
                                            </div>
                                            <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                                                {op.description}
                                            </div>
                                        </div>
                                        <div className="p-3 pt-2">
                                            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/30 px-3 py-3">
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
                                                        <ValueComponent value={dragValue} />
                                                    </div>
                                                ) : null}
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
    );
}

