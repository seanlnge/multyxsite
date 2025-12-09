"use client";

import { useMemo, useState } from "react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import {
    NODE_INFO,
    NODE_TABS,
    WORKFLOW_NODE_TYPES_FOR_CREATE,
} from "../nodes/nodeInfo";
import type { NodeTabType, WorkflowNodeConfig, WorkflowNodeType } from "../reducer/types";
import { WORKFLOW_TEMPLATE_DRAG_TYPE } from "../constants/dragTypes";
import { useEditor } from "../reducer/provider";
import SingleLineCodeEditor from "~/app/components/editor/SingleLineCodeEditor";
import { isWorkflowNodeType } from "../utils";

const WORKFLOW_TEMPLATE_TYPES: WorkflowNodeType[] = ["trigger", "receiver", ...WORKFLOW_NODE_TYPES_FOR_CREATE];
const TAB_ORDER: NodeTabType[] = ["events", "control", "loops", "other", "objects"];

type TemplateValues = {
    nodeName: string;
    triggerSource: string;
    triggerEvent: string;
    receiverSignal: string;
    callFunction: string;
    ifExpression: string;
    switchExpression: string;
    loopIterable: string;
    directorDisplay: string;
    directorSend: string;
    raceFunction: string;
    raceContext: string;
    scriptContext: string;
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
    directorDisplay: "",
    directorSend: "",
    raceFunction: "",
    raceContext: "Result",
    scriptContext: "Result",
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
        case "race":
            return {
                context: { name: values.raceContext || "Result", type: "number" },
                initialRaceFunction: values.raceFunction || "",
            };
        case "switch":
            return { expression: values.switchExpression || "" };
        case "if":
            return { expression: values.ifExpression || "" };
        case "loop":
            return {
                iterableExpression: values.loopIterable || "",
                context: { name: "element", type: "any" },
            };
        case "director":
            return {
                displayId: values.directorDisplay || "",
                sendExpression: values.directorSend || "",
            };
        case "script":
            return { context: { name: values.scriptContext || "Result", type: "any" } };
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

    const displayNodes = useMemo(
        () => Object.values(state.nodes).filter((n) => n.nodeType === "display"),
        [state.nodes]
    );

    const triggerSources = useMemo(() => {
        const basisTypes = ["client", "team", "state", "function", "signal"];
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
            case "client":
                return ["join", "leave", "update", ...((node as any).node.controller || [])];
            case "state":
                return ["truthy"];
            default:
                return ["update"];
        }
    };

    const sourceName = useMemo(() => {
        if (values.triggerSource === "multyx") return "Multyx";
        return state.nodes[values.triggerSource]?.nodeName ?? "Node";
    }, [state.nodes, values.triggerSource]);

    const selectedFunctionName = useMemo(() => {
        return functionNodes.find((f) => f.nodeId === values.callFunction)?.nodeName ?? "function";
    }, [functionNodes, values.callFunction]);

    const selectedRaceFunctionName = useMemo(() => {
        return functionNodes.find((f) => f.nodeId === values.raceFunction)?.nodeName ?? "function";
    }, [functionNodes, values.raceFunction]);

    const selectedDisplayName = useMemo(() => {
        return displayNodes.find((d) => d.nodeId === values.directorDisplay)?.nodeName ?? "display";
    }, [displayNodes, values.directorDisplay]);

    const pillClass = `inline-flex items-center gap-2 rounded-lg ${nodeInfo.bgColor} text-white shadow-md px-4 py-2 font-semibold whitespace-nowrap`;

    const renderNodeText = () => {
        switch (nodeType) {
            case "trigger": {
                const eventLabel = values.triggerEvent?.trim();
                return (
                    <>
                        <span className="text-[11px] tracking-wide">When</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{sourceName}</span>
                        {eventLabel && (
                            <>
                                <span className="text-[11px] tracking-wide">does</span>
                                <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{eventLabel}</span>
                            </>
                        )}
                    </>
                );
            }
            case "receiver":
                return (
                    <>
                        <span className="text-[11px] tracking-wide">On signal</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">{values.receiverSignal || "Signal"}</span>
                        <span className="text-[11px] tracking-wide">from Client</span>
                    </>
                );
            case "call":
                return (
                    <>
                        <span className="text-[11px] tracking-wide">Call</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">
                            {selectedFunctionName}()
                        </span>
                        <span className="text-[11px] tracking-wide">and store result to</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">Return</span>
                    </>
                );
            case "if":
                return (
                    <>
                        <span className="text-[11px] tracking-wide">If</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">
                            {values.ifExpression || "(condition)"}
                        </span>
                    </>
                );
            case "switch":
                return (
                    <>
                        <span className="text-[11px] tracking-wide">Switch</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">
                            {values.switchExpression || "(value)"}
                        </span>
                    </>
                );
            case "loop":
                return (
                    <>
                        <span className="text-[11px] tracking-wide">Loop over</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">
                            {values.loopIterable || "(iterable)"}
                        </span>
                    </>
                );
            case "director":
                return (
                    <>
                        <span className="text-[11px] tracking-wide">Show</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">
                            {selectedDisplayName}
                        </span>
                        <span className="text-[11px] tracking-wide">to</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">
                            {values.directorSend || "Client"}
                        </span>
                    </>
                );
            case "race":
                return (
                    <>
                        <span className="text-[11px] tracking-wide">Race</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">
                            {selectedRaceFunctionName}
                        </span>
                    </>
                );
            case "random":
                return (
                    <>
                        <span className="text-[11px] tracking-wide">Randomly choose a path</span>
                    </>
                );
            case "script":
                return (
                    <>
                        <span className="text-[11px] tracking-wide">Script</span>
                        <span className="font-mono text-sm px-2 py-1 rounded bg-white/10">
                            {values.scriptContext || "Result"}
                        </span>
                    </>
                );
            default:
                return <span className="text-[11px] tracking-wide">{nodeInfo.label}</span>;
        }
    };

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
            case "race":
                return (
                    <div className="grid gap-2">
                        <Select
                            value={values.raceFunction}
                            onValueChange={(v) => updateValues({ raceFunction: v })}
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
                        <Input
                            value={values.raceContext}
                            onChange={(e) => updateValues({ raceContext: e.target.value })}
                            placeholder="Context name"
                            className="h-8"
                        />
                    </div>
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
            case "director":
                return (
                    <div className="grid gap-2">
                        <Select
                            value={values.directorDisplay}
                            onValueChange={(v) => updateValues({ directorDisplay: v })}
                        >
                            <SelectTrigger className="h-8">
                                <SelectValue placeholder="Select display" />
                            </SelectTrigger>
                            <SelectContent>
                                {displayNodes.map((d) => (
                                    <SelectItem key={d.nodeId} value={d.nodeId}>
                                        {d.nodeName}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <SingleLineCodeEditor
                            value={values.directorSend}
                            onChange={(v) => updateValues({ directorSend: v })}
                            language="ts"
                            allowedNodeIds={Object.keys(state.nodes)}
                            nodesMap={state.nodes}
                        />
                    </div>
                );
            case "script":
                return (
                    <Input
                        value={values.scriptContext}
                        onChange={(e) => updateValues({ scriptContext: e.target.value })}
                        placeholder="Context name"
                        className="h-8"
                    />
                );
            default:
                return <div className="text-[11px] text-slate-500">No template fields.</div>;
        }
    };

    return (
        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm">
            <div className="space-y-3">
                <div
                    className="relative inline-flex cursor-grab active:cursor-grabbing"
                    draggable
                    onDragStart={handleDragStart}
                >
                    <div className={pillClass}>
                        {Icon && <Icon className="w-4 h-4 text-white" />}
                        {renderNodeText()}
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

export default function WorkflowTemplatePanel() {
    const [values, setValues] = useState<TemplateValues>(initialValues);
    const { state, editor } = useEditor();

    const templates = useMemo(
        () =>
            WORKFLOW_TEMPLATE_TYPES.filter(
                (nodeType) =>
                    isWorkflowNodeType(nodeType) && NODE_INFO[nodeType]?.nodeTab === state.activeNodeTab
            ),
        [state.activeNodeTab]
    );

    return (
        <div className="h-full flex flex-col bg-white dark:bg-slate-900">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Workflow Templates
                </div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                    Drag a template onto an edge to insert it.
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

