"use client";

import { useMemo, useState } from "react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Input } from "~/app/components/ui/input";
import { useControl } from "@edit/controller/reducer";
import { WORKFLOW_TYPE_INFO } from "@edit/nodes/nodeInfo";
import type { WorkflowNodeType, WorkflowNodeConfig, Value } from "@edit/reducer/types";
import { WORKFLOW_TEMPLATE_DRAG_TYPE } from "@edit/constants/dragTypes";
import { isWorkflowNodeType } from "@edit/utils";

type TemplateValues = {
    nodeName: string;
};

const initialValues: TemplateValues = {
    nodeName: "",
};

const TEMPLATE_BY_SUBCATEGORY: Record<string, WorkflowNodeType[]> = {
    events: ["trigger"],
    conditions: ["if"],
    loops: ["loop"],
};

const literalValue = <T extends Value["type"]>(type: T, value: T extends "number" ? number : T extends "boolean" ? boolean : string): Value => ({
    nodeType: "value",
    isLiteral: true,
    type,
    value,
});

function buildConfig(type: WorkflowNodeType, values: TemplateValues): WorkflowNodeConfig {
    switch (type) {
        case "trigger":
            return {
                condition: literalValue("boolean", true),
            };
        case "if":
            return { expression: literalValue("boolean", true) };
        case "loop":
            return {
                iterateCount: literalValue("number", 1),
            };
        default:
            return {};
    }
}

type TemplateCardProps = {
    nodeType: WorkflowNodeType;
    values: TemplateValues;
    updateValues: (next: Partial<TemplateValues>) => void;
};

function TemplateCard({ nodeType, values, updateValues }: TemplateCardProps) {
    const nodeInfo = WORKFLOW_TYPE_INFO[nodeType];
    const Icon = nodeInfo.icon;

    const pillClass = `inline-flex items-center gap-2 rounded-lg ${nodeInfo.bgColor} text-white shadow-md px-4 py-2 font-semibold whitespace-nowrap`;

    const handleDragStart = (event: React.DragEvent) => {
        const payload = {
            nodeType,
            config: buildConfig(nodeType, values),
            nodeName: values.nodeName || nodeInfo.label,
        };
        event.dataTransfer.setData(WORKFLOW_TEMPLATE_DRAG_TYPE, JSON.stringify(payload));
        event.dataTransfer.effectAllowed = "move";
    };

    return (
        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-xs">
            <div className="space-y-3">
                <div
                    className="relative inline-flex cursor-grab active:cursor-grabbing"
                    draggable
                    onDragStart={handleDragStart}
                >
                    <div className={pillClass}>
                        {Icon && <Icon className="w-4 h-4 text-white" />}
                        <span className="text-[11px] tracking-wide">{nodeInfo.label}</span>
                    </div>
                </div>
                <div className="space-y-2">
                    <Input
                        value={values.nodeName}
                        onChange={(e) => updateValues({ nodeName: e.target.value })}
                        placeholder={`${nodeInfo.label} name`}
                        className="h-8"
                    />
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Uses default parameters; edit values after placing the node.
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function ControlTab({ activeSubcategoryId }: { activeSubcategoryId?: string }) {
    const { selectSubcategory } = useControl();
    const [values, setValues] = useState<TemplateValues>(initialValues);
    const subcategory = activeSubcategoryId ?? "events";
    const templates = useMemo(() => {
        const list = TEMPLATE_BY_SUBCATEGORY[subcategory] ?? TEMPLATE_BY_SUBCATEGORY.events;
        return list?.filter(isWorkflowNodeType) ?? [];
    }, [subcategory]);

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Workflow</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                    Drag a block to the canvas to add it to your workflow.
                </div>
                <div className="mt-2 flex flex-row justify-start gap-2">
                    <button
                        className={`rounded-md border px-2 py-1 text-xs transition ${
                            subcategory === "events"
                                ? "bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                        }`}
                        onClick={() => selectSubcategory("events")}
                    >
                        Events
                    </button>
                    <button
                        className={`rounded-md border px-2 py-1 text-xs transition ${
                            subcategory === "conditions"
                                ? "bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                        }`}
                        onClick={() => selectSubcategory("conditions")}
                    >
                        Conditions
                    </button>
                    <button
                        className={`rounded-md border px-2 py-1 text-xs transition ${
                            subcategory === "loops"
                                ? "bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                        }`}
                        onClick={() => selectSubcategory("loops")}
                    >
                        Loops
                    </button>
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 grid gap-3">
                    {templates.length === 0 ? (
                        <div className="rounded-md border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
                            No templates for this tab.
                        </div>
                    ) : (
                        templates.map((type) => (
                            <TemplateCard
                                key={type}
                                nodeType={type}
                                values={values}
                                updateValues={(next) => setValues((prev) => ({ ...prev, ...next }))}
                            />
                        ))
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}

