"use client";

import { useMemo, useState } from "react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { useControl } from "@edit/controller/reducer";
import {
    NODE_INFO,
} from "@edit/nodes/nodeInfo";
import type { WorkflowNodeType, WorkflowNodeConfig } from "@edit/reducer/types";
import { WORKFLOW_TEMPLATE_DRAG_TYPE } from "@edit/constants/dragTypes";
import { useEditor } from "@edit/reducer/provider";
import { isWorkflowNodeType } from "@edit/utils";

type TemplateValues = {
    nodeName: string;
    triggerSource: string;
    triggerEvent: string;
    receiverSignal: string;
    callFunction: string;
    ifExpression: string;
    switchExpression: string;
    loopIterable: string;
};

const initialValues: TemplateValues = {
    nodeName: "",
    triggerSource: "multyx",
    triggerEvent: "update",
    receiverSignal: "",
    callFunction: "",
    ifExpression: "",
    switchExpression: "",
    loopIterable: "",
};

const TEMPLATE_BY_SUBCATEGORY: Record<string, WorkflowNodeType[]> = {
    events: ["trigger", "receiver"],
    conditions: ["if", "switch"],
    loops: ["loop"],
};

function buildConfig(type: WorkflowNodeType, values: TemplateValues): WorkflowNodeConfig {
    switch (type) {
        case "trigger":
            return {
                condition: {
                    uuid: values.triggerSource || "multyx",
                    state: values.triggerEvent || "update",
                    positive: true,
                    and: null,
                    or: null,
                },
                triggerOn: "frame",
            };
        case "receiver":
            return { signalName: values.receiverSignal || "" };
        case "call":
            return { functionUuid: values.callFunction || "" };
        case "switch":
            return { expression: values.switchExpression || "" };
        case "if":
            return { expression: values.ifExpression || "" };
        case "loop":
            return {
                iterableExpression: values.loopIterable || "",
                context: { name: "element", type: "any" },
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
    const { state } = useEditor();
    const nodeInfo = NODE_INFO[nodeType];
    const Icon = nodeInfo.icon;

    const functionNodes = useMemo(
        () => Object.values(state.nodes).filter((n) => n.nodeType === "function"),
        [state.nodes]
    );

    const triggerSources = useMemo(() => {
        const basisTypes = ["player", "team", "state", "function", "signal", "object"];
        const basisNodes = Object.values(state.nodes).filter((n) => basisTypes.includes(n.nodeType));
        return [{ nodeId: "multyx", nodeName: "Multyx", nodeType: "multyx" as const }, ...basisNodes];
    }, [state.nodes]);

    const getEventOptions = () => {
        const sourceId = values.triggerSource;
        if (sourceId === "multyx") return ["initialize", "join", "leave", "update"];
        const node = state.nodes[sourceId];
        if (!node) return ["update"];
        switch (node.nodeType) {
            case "team":
                return ["join", "leave", "update", "initialize"];
            case "function":
                return ["return"];
            case "signal":
                return ["signal"];
            case "player":
                return ["join", "leave", "update", ...((node as any).node.controller || [])];
            case "state":
                return ["truthy"];
            default:
                return ["update"];
        }
    };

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

    const renderTemplateField = () => {
        switch (nodeType) {
            case "trigger":
                return (
                    <div className="grid gap-2">
                        <Select
                            value={values.triggerSource}
                            onValueChange={(v) => updateValues({ triggerSource: v })}
                        >
                            <SelectTrigger className="h-8">
                                <SelectValue placeholder="Select source" />
                            </SelectTrigger>
                            <SelectContent>
                                {triggerSources.map((src) => (
                                    <SelectItem key={src.nodeId} value={src.nodeId}>
                                        {src.nodeName} ({src.nodeType})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select
                            value={values.triggerEvent}
                            onValueChange={(v) => updateValues({ triggerEvent: v })}
                        >
                            <SelectTrigger className="h-8">
                                <SelectValue placeholder="Event" />
                            </SelectTrigger>
                            <SelectContent>
                                {getEventOptions().map((evt) => (
                                    <SelectItem key={evt} value={evt}>
                                        {evt}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                );
            case "receiver":
                return (
                    <Input
                        value={values.receiverSignal}
                        onChange={(e) => updateValues({ receiverSignal: e.target.value })}
                        placeholder="Signal name"
                        className="h-8"
                    />
                );
            case "call":
                return (
                    <Select
                        value={values.callFunction}
                        onValueChange={(v) => updateValues({ callFunction: v })}
                    >
                        <SelectTrigger className="h-8">
                            <SelectValue placeholder="Select function" />
                        </SelectTrigger>
                        <SelectContent>
                            {functionNodes.map((fn) => (
                                <SelectItem key={fn.nodeId} value={fn.nodeId}>
                                    {fn.nodeName}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                );
            case "switch":
                return (
                    <SingleLineCodeEditor
                        value={values.switchExpression}
                        onChange={(v) => updateValues({ switchExpression: v })}
                        language="ts"
                        allowedNodeIds={Object.keys(state.nodes)}
                        nodesMap={state.nodes}
                    />
                );
            case "if":
                return (
                    <SingleLineCodeEditor
                        value={values.ifExpression}
                        onChange={(v) => updateValues({ ifExpression: v })}
                        language="ts"
                        allowedNodeIds={Object.keys(state.nodes)}
                        nodesMap={state.nodes}
                    />
                );
            case "loop":
                return (
                    <SingleLineCodeEditor
                        value={values.loopIterable}
                        onChange={(v) => updateValues({ loopIterable: v })}
                        language="ts"
                        allowedNodeIds={Object.keys(state.nodes)}
                        nodesMap={state.nodes}
                    />
                );
            default:
                return <div className="text-[11px] text-slate-500">No template fields.</div>;
        }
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
                    {renderTemplateField()}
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

