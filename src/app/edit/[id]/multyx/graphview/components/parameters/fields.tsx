import { type Variable, type ParameterType, type WorkspaceNode, BasisFields, ValueParameterInfo } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";
import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, GripVertical } from "lucide-react";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";

import { StringTemplateComponent } from "./strings";
import { NumberTemplateComponent } from "./numbers";
import { BooleanTemplateComponent } from "./booleans";
import { PlayerTemplateComponent } from "./player";
import { AgentTemplateComponent } from "./agent";
import { TeamTemplateComponent } from "./team";
import { EntityComponent } from "./entity";
import { UiComponent } from "./ui";
import { FunctionTemplateComponent } from "./function";
import { VectorTemplateComponent } from "./vector";

import {
    MULTYX_VALUE_MIME,
    useValueDrop,
} from "./valuedrop";

export const TEAM_FIELDS = Object.entries(BasisFields.team).map(([name, type]) => ({
    name,
    type: type as ParameterType,
    description: `The team's ${name}`,
}));

export const PLAYER_FIELDS = Object.entries(BasisFields.player).map(([name, type]) => ({
    name,
    type: type as ParameterType,
    description: `The player's ${name}`,
}));

export const AGENT_FIELDS = [
    { name: "id", type: "string", description: "The agent's id" },
    { name: "name", type: "string", description: "The agent's name" },
] as const;

export const ENTITY_FIELDS = Object.entries(BasisFields.entity).map(([name, type]) => ({
    name,
    type: type as ParameterType,
    description: `The entity's ${name}`,
}));

export const UI_FIELDS = Object.entries(BasisFields.ui).map(([name, type]) => ({
    name,
    type: type as ParameterType,
    description: `The UI element's ${name}`,
}));

export const VECTOR_FIELDS = [
    { name: "x", type: "number" as const, description: "The vector's x coordinate" },
    { name: "y", type: "number" as const, description: "The vector's y coordinate" },
] as const;

export function ListTemplateComponent({ label, itemType }: { label?: React.ReactNode; itemType: ParameterType }) {
    const itemTypeText = typeof itemType === "string" ? itemType : "List";
    return (
        <div className={`inline-flex items-center gap-2 ${ValueParameterInfo.list.bgColor} rounded-sm px-2 py-1 border-2 border-black/20 font-mono text-lg text-white`}>
            <span className="font-semibold">{label ?? "List"}</span>
            <TypeBadge type={itemType} label={itemTypeText} />
        </div>
    );
}

export function TypeBadge({ type, label }: { type: ParameterType; label?: React.ReactNode }) {
    if (typeof type === "object" && type !== null && "nodeType" in type && type.nodeType === "list") {
        return <ListTemplateComponent label={label} itemType={type.itemType as ParameterType} />;
    }
    if (typeof type !== "string") return null; // Simplified for now
    switch (type) {
        case "number": return <NumberTemplateComponent label={label} />;
        case "string": return <StringTemplateComponent label={label} />;
        case "boolean": return <BooleanTemplateComponent label={label} />;
        case "player": return <PlayerTemplateComponent label={label} />;
        case "team": return <TeamTemplateComponent label={label} />;
        case "entity": return <EntityComponent label={label} />;
        case "ui": return <UiComponent label={label} />;
        case "agent": return <AgentTemplateComponent label={label} />;
        case "function": return <FunctionTemplateComponent label={label} />;
        case "vector": return <VectorTemplateComponent label={label} />;
        default: return null;
    }
}

export function DraggableFieldItem({
    name,
    type,
    description,
    basisNodeId,
    onDragStart: onDragStartProp,
    variableIdPrefix,
    ownerNodeIdOverride,
    indicator,
}: {
    name: string;
    type: ParameterType;
    description: string;
    basisNodeId: string;
    onDragStart?: () => void;
    variableIdPrefix?: string;
    ownerNodeIdOverride?: string;
    indicator?: React.ReactNode;
}) {
    const { state } = useEditor();
    const { setDragged } = useValueDrop();
    const [isOpen, setIsOpen] = useState(false);

    const isExpandable = useMemo(() => {
        return typeof type === "string" && ["player", "team", "entity", "ui", "function", "agent", "vector"].includes(type);
    }, [type]);

    const nestedFields = useMemo(() => {
        if (!isOpen || !isExpandable) return [];
        if (type === "vector") return VECTOR_FIELDS.map(f => ({
            name: f.name,
            type: f.type as ParameterType,
            description: f.description,
            basisNodeId: undefined as string | undefined,
        }));
        if (type === "entity") return ENTITY_FIELDS.map(f => ({
            name: f.name,
            type: f.type,
            description: f.description,
            basisNodeId: undefined as string | undefined,
        }));
        if (type === "ui") return UI_FIELDS.map(f => ({
            name: f.name,
            type: f.type,
            description: f.description,
            basisNodeId: undefined as string | undefined,
        }));
        if (type === "player") {
            const node = Object.values(state.nodes).find((n) => n?.nodeType === "player");
            const schemaFields = (node?.nodeType === "player")
                ? Object.entries(node.node.schema ?? {}).map(([fname, entry]) => ({
                    name: fname,
                    type: entry.type as ParameterType,
                    description: "No description",
                    basisNodeId: node.id as string | undefined,
                }))
                : [];

            return [
                ...PLAYER_FIELDS.map(f => ({
                    name: f.name,
                    type: f.type,
                    description: f.description,
                    basisNodeId: undefined as string | undefined,
                })),
                ...schemaFields
            ];
        }
        if (type === "agent") return AGENT_FIELDS.map(f => ({
            name: f.name,
            type: f.type as ParameterType,
            description: f.description,
            basisNodeId: undefined as string | undefined,
        }));
        if (type === "team") return TEAM_FIELDS.map(f => ({
            name: f.name,
            type: f.type,
            description: f.description,
            basisNodeId: undefined as string | undefined,
        }));
        if (type === "function") {
            const node = state.nodes[basisNodeId];
            if (node?.nodeType === "workflow") {
                const schema = node.schema ?? [];
                return schema.map(entry => ({
                    name: entry.name,
                    type: entry.type,
                    description: "No description",
                    basisNodeId: node.id,
                }));
            }
        }
        return [];
    }, [isOpen, isExpandable, type, state.nodes, basisNodeId]);

    const dragValue: Variable = {
        nodeType: "variable",
        ownerNodeId: ownerNodeIdOverride ?? basisNodeId,
        variableId: variableIdPrefix ? `${variableIdPrefix}.${name}` : name,
        isSpawn: false,
        isLiteral: false,
    };

    const currentFullVariableId = variableIdPrefix ? `${variableIdPrefix}.${name}` : name;

    return (
        <div className="flex flex-col">
            <div
                className="flex items-center p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing group min-w-0"
                draggable
                onDragStart={(e) => {
                    e.stopPropagation();
                    e.dataTransfer.effectAllowed = "copy";
                    e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(dragValue));
                    e.dataTransfer.setData("text/plain", JSON.stringify(dragValue));
                    setDragged({ expr: dragValue, mode: "copy" });
                    onDragStartProp?.();
                }}
                onDragEnd={() => setDragged(null)}
                onPointerDown={(e) => {
                    // Prevent ReactFlow node-drag from hijacking pointer events intended for parameter drag/drop.
                    e.stopPropagation();
                }}
            >
                <div className="shrink-0 text-slate-500 mr-1 group-hover:text-slate-300 transition-colors">
                    <GripVertical size={12} />
                </div>
                <div className="shrink-0 scale-75 origin-left">
                    <TypeBadge type={type} label={name} />
                </div>
                <div className="flex-1 min-w-0 ml-4 flex items-center justify-end gap-1.5">
                    <span className="text-[10px] text-slate-500 truncate block text-right">{description}</span>
                    {indicator}
                </div>
                {isExpandable && (
                    <button
                        className="p-1 rounded-sm hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setIsOpen(!isOpen);
                        }}
                    >
                        {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                    </button>
                )}
            </div>
            {isOpen && nestedFields.length > 0 && (
                <div className="pl-4 flex flex-col border-l border-slate-200 dark:border-slate-800 ml-4 mb-1">
                    {nestedFields.map((f) => (
                        <DraggableFieldItem
                            key={f.name}
                            name={f.name}
                            type={f.type}
                            description={f.description}
                            basisNodeId={f.basisNodeId ?? basisNodeId}
                            onDragStart={onDragStartProp}
                            variableIdPrefix={currentFullVariableId}
                            ownerNodeIdOverride={ownerNodeIdOverride}
                        />
                    ))}
                </div>
            )}
            {isOpen && nestedFields.length === 0 && (
                <div className="pl-8 py-1 text-[10px] text-slate-400 italic">
                    No fields
                </div>
            )}
        </div>
    );
}

export function BasisFieldMenu({
    basisNodeId,
    type,
    onDragStart,
    variableIdPrefix,
    ownerNodeIdOverride,
    isInstance,
    name,
    onNameChange,
    onNameBlur,
    canRename,
}: {
    basisNodeId?: string;
    type?: "player" | "team" | "entity" | "ui" | "function" | "agent" | "vector" | "variable";
    onDragStart?: () => void;
    variableIdPrefix?: string;
    ownerNodeIdOverride?: string;
    isInstance?: boolean;
    name?: string;
    onNameChange?: (val: string) => void;
    onNameBlur?: () => void;
    canRename?: boolean;
}) {
    const { state } = useEditor();
    const node = basisNodeId ? state.nodes[basisNodeId] : undefined;

    const describeNode = useMemo(() => {
        if (type !== "function") return undefined;
        if (node?.nodeType === "workflow" && node.type === "describe") return node;
        return undefined;
    }, [type, node]);

    const fields = useMemo(() => {
        if (!type) return [];
        const base = type === "entity" ? ENTITY_FIELDS 
                   : type === "player" ? PLAYER_FIELDS
                   : type === "team" ? TEAM_FIELDS
                   : type === "ui" ? UI_FIELDS
                   : type === "agent" ? AGENT_FIELDS
                   : type === "vector" ? VECTOR_FIELDS
                   : [];
        
        const showSchema = (type === "player") || (!!isInstance && type === "team") || (type === "function");
        const schemaFields = (() => {
            if (!showSchema) return [];

            if (type === "function") {
                const schema = describeNode?.schema ?? [];
                return schema.map((entry) => ({
                    name: entry.name,
                    type: entry.type,
                    description: "No description",
                }));
            }

            if (node?.nodeType === "player" || node?.nodeType === "team") {
                const rec = (node as WorkspaceNode<"player" | "team">)?.node?.schema ?? {};
                return Object.entries(rec).map(([fname, entry]) => ({
                    name: fname,
                    type: entry.type as ParameterType,
                    description: "No description",
                }));
            }

            return [];
        })();

        return [...base, ...schemaFields];
    }, [type, node, isInstance, describeNode]);

    return (
        <div className="flex flex-col min-w-[220px] w-fit">
            {canRename && (
                <div className="px-3 py-2 border-b flex flex-row items-center gap-2 border-slate-900/30 dark:border-m-white/15">
                    <span className="text-xs font-semibold text-nowrap text-slate-200">Name</span>
                    <input
                        className="w-full bg-transparent outline-hidden text-sm font-mono px-2 py-1 rounded-md border border-slate-900/25 focus:border-slate-900/60 dark:border-m-white/15 dark:focus:border-m-white/35"
                        value={name}
                        onChange={(e) => onNameChange?.(e.target.value)}
                        onBlur={onNameBlur}
                    />
                </div>
            )}
            {type && (
                <ScrollArea className="flex flex-col p-1 max-h-[300px] w-full">
                    <div className="px-2 py-1.5 flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            {type} Fields
                        </span>
                    </div>
                    
                    {type === "function" && describeNode && (
                        <div className="flex flex-col p-1">
                            {(describeNode.schema ?? []).map((info) => (
                                <DraggableFieldItem
                                    key={info.id}
                                    name={info.name}
                                    type={info.type}
                                    description=""
                                    basisNodeId={describeNode.id}
                                    onDragStart={onDragStart}
                                    variableIdPrefix={variableIdPrefix}
                                    ownerNodeIdOverride={ownerNodeIdOverride}
                                />
                            ))}
                        </div>
                    )}

                    {type !== "function" && fields.map((f) => (
                        <DraggableFieldItem
                            key={f.name}
                            name={f.name}
                            type={f.type}
                            description={f.description}
                            basisNodeId={basisNodeId ?? ""}
                            onDragStart={onDragStart}
                            variableIdPrefix={variableIdPrefix}
                            ownerNodeIdOverride={ownerNodeIdOverride}
                        />
                    ))}
                    
                    {fields.length === 0 && type !== "function" && (
                        <div className="p-4 text-xs text-slate-500 italic">No fields found for this {type}.</div>
                    )}
                    
                    <ScrollBar orientation="vertical" />
                </ScrollArea>
            )}
        </div>
    );
}

