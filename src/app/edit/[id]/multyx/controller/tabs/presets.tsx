"use client";

import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Input } from "~/app/components/ui/input";
import { Search, ChevronDown, Plus } from "lucide-react";
import { useState, useMemo } from "react";
import { WORKFLOW_TEMPLATE_DRAG_TYPE } from "@edit/constants/dragTypes";
import { ParameterComponent } from "@edit/graphview/components/parameters/parameter";
import { useEditor } from "@edit/reducer/provider";
import { getParameterTypes } from "@edit/workflow/utils";
import { WorkflowNodeInfo } from "@edit/utils";
import { PRE_MADE_ITEMS, type PresetItem } from "./premade";
import { ValueParameterInfo, type ParameterType } from "~/server/workspace/nodes/value";

function PreviewTypeSelector({ type }: { type: ParameterType }) {
    const typeName = typeof type === "string" ? type : "list";
    return (
        <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-white/20 text-slate-100 text-[10px] font-mono border border-white/10">
            <span>{typeName}</span>
            <ChevronDown className="w-2.5 h-2.5 opacity-70" />
        </div>
    );
}

function PreviewVariable({ name, type, isSpawn, size = "md" }: { name: string, type: ParameterType, isSpawn?: boolean, size?: "sm" | "md" }) {
    const typeStr = typeof type === "string" ? type : "list";
    const info = ValueParameterInfo[typeStr];
    
    const bg = info?.bgColor ?? "bg-zinc-400";
    const shape = info?.shape ?? "round";
    
    const spawnStyle = isSpawn ? {
        backgroundImage: `repeating-linear-gradient(
            -45deg,
            transparent,
            transparent 4px,
            rgba(0, 0, 0, 0.1) 4px,
            rgba(0, 0, 0, 0.1) 8px
        )`
    } : {};

    if (shape === "hex") {
        const wrapperClip = { clipPath: "polygon(6px 0, calc(100% - 6px) 0, 100% 50%, calc(100% - 6px) 100%, 6px 100%, 0 50%)" } as const;
        const innerClip = { 
            clipPath: "polygon(5px 0, calc(100% - 5px) 0, 100% 50%, calc(100% - 5px) 100%, 5px 100%, 0 50%)",
            ...spawnStyle 
        } as const;

        return (
            <div className="p-px bg-slate-900 shadow-xs" style={wrapperClip}>
                <div className={`${bg} inline-flex items-center gap-1 font-mono text-nowrap w-min px-1.5 py-0.5 text-[10px] text-white`} style={innerClip}>
                    <span className="font-semibold">{name}</span>
                </div>
            </div>
        );
    }

    const rounding = shape === "round" ? "rounded-full" : "rounded-sm";
    return (
        <div
            className={`inline-flex items-center gap-1 ${bg} font-mono text-nowrap w-min px-1.5 py-0.5 text-[10px] text-white ${rounding} border-2 border-slate-900 shadow-xs`}
            style={spawnStyle}
        >
            <span className="font-semibold">{name}</span>
        </div>
    );
}

function PreviewParameter({ value, variables, size = "md" }: { value: any, variables: any, size?: "sm" | "md" }) {
    if (value.nodeType === "variable") {
        const varInfo = variables[value.variableId];
        return (
            <div className="inline-flex items-center gap-1">
                {value.isSpawn && <PreviewTypeSelector type={varInfo?.type ?? "any"} />}
                <PreviewVariable name={varInfo?.name ?? value.variableId} type={varInfo?.type ?? "any"} isSpawn={value.isSpawn} size={size} />
            </div>
        );
    }
    return (
        <div className="scale-75 origin-left">
            <ParameterComponent
                value={value}
                types={["any"]}
                inUse={false}
                size="sm"
            />
        </div>
    );
}

function PresetItemCard({ item }: { item: PresetItem }) {
    const { state } = useEditor();
    const nodeInfo = WorkflowNodeInfo[item.subtree.type];

    const handleDragStart = (event: React.DragEvent) => {
        const payload = { subtree: item.subtree };
        event.dataTransfer.setData(WORKFLOW_TEMPLATE_DRAG_TYPE, JSON.stringify(payload));
        event.dataTransfer.effectAllowed = "move";
        window.dispatchEvent(new CustomEvent("workflow-template-start"));
    };

    const renderNodePreview = () => {
        if (item.subtree.type === "describe") {
            const funcVar = item.subtree.parameters[0]?.nodeType === "variable" ? item.subtree.parameters[0] : null;
            const funcName = funcVar ? (item.subtree.variables[funcVar.variableId]?.name ?? "function") : "function";
            const schema = item.subtree.schema ?? [];

            return (
                <div className={`${nodeInfo.bgColor} border-2 border-black/20 inline-flex flex-col overflow-hidden rounded-lg text-white shadow-md w-full`}>
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 font-semibold whitespace-nowrap overflow-hidden">
                        <div className="flex font-mono items-center gap-2 tracking-wide text-xs">
                            <span className="opacity-80">Describe function</span>
                            <div className="bg-white/10 px-2 py-0.5 rounded border border-white/10 truncate">
                                {funcName}
                            </div>
                        </div>
                    </div>
                    {schema.map((field, i) => {
                        const paramIdx = i + 1;
                        const paramValue = item.subtree.parameters[paramIdx];
                        if (!paramValue) return null;

                        return (
                            <div key={field.id} className="inline-flex items-center px-3 py-1 border-t border-black/10">
                                <div className="flex font-mono items-center gap-2 tracking-wide text-xs pl-3 font-semibold">
                                    <span className="opacity-70">With</span>
                                    <PreviewParameter value={paramValue} variables={item.subtree.variables} size="sm" />
                                </div>
                            </div>
                        );
                    })}
                    <div className="w-full py-1 border-t border-black/10 flex justify-center items-center bg-white/5">
                        <Plus size={14} className="text-white/50" />
                    </div>
                </div>
            );
        }

        return (
            <div className={`inline-flex items-center gap-2 ${nodeInfo.bgColor} min-h-12 border-2 border-black/20 text-white shadow-md px-3 py-1.5 font-semibold rounded-lg w-full overflow-hidden`}>
                <div className="flex font-mono items-center gap-2 tracking-wide text-xs flex-wrap">
                    {nodeInfo.visibleString.map((label, index) => {
                        if (typeof label === 'string') return <span key={index}>{label}</span>;
                        
                        const paramIndex = label as number;
                        const paramValue = item.subtree.parameters[paramIndex]!;

                        return (
                            <PreviewParameter key={index} value={paramValue} variables={item.subtree.variables} size="sm" />
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <div 
            className="break-inside-avoid mb-4 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm cursor-grab active:cursor-grabbing hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex flex-col"
            draggable
            onDragStart={handleDragStart}
            onDragEnd={() => window.dispatchEvent(new CustomEvent("workflow-template-end"))}
        >
            <div className="font-semibold text-sm mb-1 line-clamp-1">{item.name}</div>
            <div className="text-xs text-slate-500 mb-3 line-clamp-2">{item.description}</div>
            
            <div className="opacity-95 pointer-events-none mt-1">
                {renderNodePreview()}
            </div>
        </div>
    );
}

export default function PresetsTab() {
    const [searchQuery, setSearchQuery] = useState("");

    const filteredItems = useMemo(() => {
        if (!searchQuery.trim()) return PRE_MADE_ITEMS;
        const query = searchQuery.toLowerCase();
        return PRE_MADE_ITEMS.filter(item => 
            item.name.toLowerCase().includes(query) || 
            item.description.toLowerCase().includes(query)
        );
    }, [searchQuery]);

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-3">
                <div>
                    <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Presets</div>
                    <div className="text-sm text-slate-700 dark:text-slate-300">
                        Drag pre-made workflows onto the canvas.
                    </div>
                </div>
                
                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                        type="search"
                        placeholder="Search presets..."
                        className="pl-9 h-9 bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 focus-visible:ring-slate-400"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 columns-1 sm:columns-2 gap-4">
                    {filteredItems.map(item => (
                        <PresetItemCard key={item.id} item={item} />
                    ))}
                </div>
                {filteredItems.length === 0 && (
                    <div className="py-8 text-center text-slate-500 text-sm italic">
                        No presets found matching "{searchQuery}"
                    </div>
                )}
            </ScrollArea>
        </div>
    );
}
