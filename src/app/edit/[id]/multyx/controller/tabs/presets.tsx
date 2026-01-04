"use client";

import { ScrollArea } from "~/app/components/ui/scroll-area";
import { WORKFLOW_TEMPLATE_DRAG_TYPE } from "@edit/constants/dragTypes";
import { ParameterComponent } from "@edit/graphview/components/parameters/parameter";
import { useEditor } from "@edit/reducer/provider";
import { getParameterTypes } from "@edit/workflow/utils";
import { WorkflowNodeInfo } from "@edit/utils";
import { PRE_MADE_ITEMS, type PresetItem } from "./premade";

function PresetItemCard({ item }: { item: PresetItem }) {
    const { state } = useEditor();
    const nodeInfo = WorkflowNodeInfo[item.subtree.type];

    const handleDragStart = (event: React.DragEvent) => {
        const payload = { subtree: item.subtree };
        event.dataTransfer.setData(WORKFLOW_TEMPLATE_DRAG_TYPE, JSON.stringify(payload));
        event.dataTransfer.effectAllowed = "move";
        window.dispatchEvent(new CustomEvent("workflow-template-start"));
    };

    return (
        <div 
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-xs overflow-hidden cursor-grab active:cursor-grabbing hover:border-slate-300 transition-colors"
            draggable
            onDragStart={handleDragStart}
            onDragEnd={() => window.dispatchEvent(new CustomEvent("workflow-template-end"))}
        >
            <div className="font-semibold text-sm mb-1">{item.name}</div>
            <div className="text-xs text-slate-500 mb-3">{item.description}</div>
            
            <div className="relative inline-flex origin-left scale-60 opacity-80 pointer-events-none">
                <div className={`inline-flex items-center gap-2 ${nodeInfo.bgColor} min-h-18 border-2 border-black/20 text-white shadow-md px-4 py-2 font-semibold rounded-lg`}>
                    <div className="flex font-mono items-center gap-4 tracking-wide text-xl">
                        {nodeInfo.visibleString.map((label, index) => typeof label === 'string'
                            ? <span key={index}>{label}</span>
                            : (
                                <ParameterComponent
                                    key={index}
                                    value={item.subtree.parameters[label as number]!}
                                    types={getParameterTypes(state, item.subtree, label as number)}
                                    inUse={false}
                                    mustBeVariable={"isVariable" in nodeInfo.parameters[label as number]!}
                                    isSpawnSlot={"isSpawn" in nodeInfo.parameters[label as number]!}
                                    parameterIndex={label as number}
                                />
                            )
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function PresetsTab() {
    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Presets</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                    Drag pre-made workflows onto the canvas.
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 grid gap-3">
                    {PRE_MADE_ITEMS.map(item => (
                        <PresetItemCard key={item.id} item={item} />
                    ))}
                </div>
            </ScrollArea>
        </div>
    );
}
