"use client";

import { useMemo, useState } from "react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Input } from "~/app/components/ui/input";
import { Search, X } from "lucide-react";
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
    }, [nodeType]); // Remove state from dependencies to keep random values stable during card lifetime

    const pillClass = `inline-flex min-w-[80px] items-center gap-2 ${nodeInfo.bgColor} min-h-12 border-2 border-black/20 text-white shadow-md px-3 py-1 font-semibold whitespace-nowrap rounded-lg`;

    const handleDragStart = (event: React.DragEvent) => {
        const payload = { nodeType };
        event.dataTransfer.setData(WORKFLOW_TEMPLATE_DRAG_TYPE, JSON.stringify(payload));
        event.dataTransfer.effectAllowed = "move";
        window.dispatchEvent(new CustomEvent("workflow-template-start"));
    };

    return (
        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
            <div
                className="relative inline-flex cursor-grab active:cursor-grabbing origin-left"
                draggable
                onDragStart={handleDragStart}
                onDragEnd={() => window.dispatchEvent(new CustomEvent("workflow-template-end"))}
            >
                <div className={pillClass}>
                    <div className="flex font-mono items-center gap-2 tracking-wide text-sm">
                        {nodeInfo.visibleString.map((label, index) => typeof label === 'string'
                            ? <span key={index}>{label}</span>
                            : (
                                <ParameterComponent
                                    key={index}
                                    value={dummyNode.parameters[label]!}
                                    types={getParameterTypes(state, dummyNode, label)}
                                    inUse={false}
                                    mustBeVariable={"isVariable" in nodeInfo.parameters[label]!}
                                    isSpawnSlot={"isSpawn" in nodeInfo.parameters[label]!}
                                    parameterIndex={label}
                                    size="sm"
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
    const { state, selectSubcategory } = useControl();
    const [searchQuery, setSearchQuery] = useState("");
    const subcategory = activeSubcategoryId ?? "events";

    const workflowCategory = state.categories.find(c => c.id === "workflow");

    const templates = useMemo(() => {
        const list = Object.keys(WorkflowNodeInfo).filter((nodeType) => {
            const info = WorkflowNodeInfo[nodeType as WorkflowNodeType];
            const visibleStringText = info.visibleString
                .map((s) => (typeof s === "string" ? s : ""))
                .join(" ")
                .toLowerCase();

            const query = searchQuery.toLowerCase();

            const matchesSearch =
                searchQuery === "" ||
                visibleStringText.includes(query) ||
                nodeType.toLowerCase().includes(query) ||
                info.shortDescription.toLowerCase().includes(query);

            if (searchQuery !== "") {
                return matchesSearch;
            }

            return info.category === subcategory;
        });
        return list as WorkflowNodeType[];
    }, [subcategory, searchQuery]);

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Workflow</div>
                <div className="relative mt-3">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Search nodes..."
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
                    {WorkflowNodeCategoryList.map(category => {
                        const subcat = workflowCategory?.subcategories?.find(s => s.id === category);
                        const color = subcat?.color ?? "bg-slate-200";
                        const active = subcategory === category;

                        return (
                            <button
                                key={category}
                                className={`rounded-md border px-2 py-0.5 text-xs transition ${
                                    active
                                        ? `${color} border-black/20 text-white shadow-sm`
                                        : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                                }`}
                                onClick={() => {
                                    selectSubcategory(category);
                                    setSearchQuery("");
                                }}
                            >
                                {capitalize(category)}
                            </button>
                        );
                    })}
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="pl-4 pt-4 text-sm text-slate-700 dark:text-slate-300">
                    Drag a block to the canvas to add it to your workflow.
                </div>
                <div className="p-4 grid gap-3">
                    {templates.length === 0 ? (
                        <div className="rounded-md border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
                            {searchQuery ? `No results for "${searchQuery}"` : "No templates for this tab."}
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

