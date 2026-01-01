"use client";

import { useMemo } from "react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { useControl } from "@edit/controller/reducer";
import { WorkflowNodeInfo, capitalize } from "@edit/utils";
import { WorkflowNodeCategoryList, type WorkflowNodeType, type WorkflowNode } from "@edit/reducer/types";
import { WORKFLOW_TEMPLATE_DRAG_TYPE } from "@edit/constants/dragTypes";
import { useEditor } from "@edit/reducer/provider";
import { createParameterDefault, getParameterTypes } from "@edit/workflow/utils";
import { ParameterComponent } from "@edit/graphview/components/parameters/parameter";

function TemplateCard({ nodeType }: { nodeType: WorkflowNodeType }) {
    const { state } = useEditor();
    const nodeInfo = WorkflowNodeInfo[nodeType];

    const dummyNode = useMemo(() => {
        const node: WorkflowNode = {
            id: "template",
            type: nodeType,
            parameters: [],
            body: [],
            variables: {},
            nodeType: "workflow",
        };
        for (const index of nodeInfo.parameters.keys()) {
            const types = getParameterTypes(state, node, index);
            const firstType = types[0];
            if (firstType) {
                node.parameters[index] = createParameterDefault(firstType);
            }
        }
        return node;
    }, [nodeType, state, nodeInfo.parameters]);

    const pillClass = `inline-flex min-w-[100px] items-center gap-2 ${nodeInfo.bgColor} min-h-18 border-2 border-black/20 text-white shadow-md px-4 py-2 font-semibold whitespace-nowrap rounded-lg`;

    const handleDragStart = (event: React.DragEvent) => {
        const payload = { nodeType };
        event.dataTransfer.setData(WORKFLOW_TEMPLATE_DRAG_TYPE, JSON.stringify(payload));
        event.dataTransfer.effectAllowed = "move";
        window.dispatchEvent(new CustomEvent("workflow-template-start"));
    };

    return (
        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-xs overflow-hidden">
            <div
                className="relative inline-flex cursor-grab active:cursor-grabbing origin-left scale-70"
                draggable
                onDragStart={handleDragStart}
                onDragEnd={() => window.dispatchEvent(new CustomEvent("workflow-template-end"))}
            >
                <div className={pillClass}>
                    <div className="flex font-mono items-center gap-4 tracking-wide text-xl">
                        {nodeInfo.visibleString.map((label, index) => typeof label === 'string'
                            ? <span key={index}>{label}</span>
                            : (
                                <ParameterComponent
                                    key={index}
                                    value={dummyNode.parameters[label]!}
                                    types={getParameterTypes(state, dummyNode, label)}
                                    inUse={false}
                                    mustBeVariable={"isVariable" in nodeInfo.parameters[label]!}
                                    isSpawnSlot={Boolean((nodeInfo.parameters[label] as any).isSpawn)}
                                    parameterIndex={label}
                                />
                            )
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function ControlTab({ activeSubcategoryId }: { activeSubcategoryId?: string }) {
    const { selectSubcategory } = useControl();
    const subcategory = activeSubcategoryId ?? "events";
    const templates = useMemo(() => {
        const list = Object.keys(WorkflowNodeInfo).filter(nodeType => WorkflowNodeInfo[nodeType as WorkflowNodeType].category === subcategory);
        return list as WorkflowNodeType[];
    }, [subcategory]);

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Workflow</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                    Drag a block to the canvas to add it to your workflow.
                </div>
                <div className="mt-2 flex flex-row justify-start gap-2">
                    {WorkflowNodeCategoryList.map(category =>
                        <button
                            key={category}
                            className={`rounded-md border px-2 py-1 text-xs transition ${
                                subcategory === category
                                    ? "bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                                    : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                            }`}
                            onClick={() => selectSubcategory(category)}
                        >
                            {capitalize(category)}
                        </button>
                    )}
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
                            />
                        ))
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}

