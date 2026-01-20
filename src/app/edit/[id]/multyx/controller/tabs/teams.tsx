"use client";

import { useMemo, useState } from "react";
import { Plus, ArrowLeft, Trash2, ChevronDown, GripVertical, Info } from "lucide-react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Button } from "~/app/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from "~/app/components/ui/dropdown-menu";
import { useEditor } from "../../reducer/provider";
import { useControl } from "../reducer";
import type { WorkspaceNode, ParameterType, Variable } from "../../reducer/types";
import { TeamTemplateComponent } from "~/app/edit/[id]/multyx/graphview/components/parameters/team";
import { EntityComponent } from "~/app/edit/[id]/multyx/graphview/components/parameters/entity";
import { MULTYX_VALUE_MIME, useValueDrop } from "../../graphview/components/parameters/valuedrop";

type TeamNode = WorkspaceNode<"team">;
type EntityNode = WorkspaceNode<"entity">;
type SchemaEntry = { type: ParameterType; id?: string | null | undefined; description?: string };

type Props = {
    teams: TeamNode[];
    activeSubcategoryId?: string;
};

const allowedTypes = ["number", "string", "boolean", "player", "agent", "team", "entity"] as const satisfies readonly ParameterType[];

const formatParameterType = (valueType: ParameterType): string => {
    if (typeof valueType === "string") return valueType;
    if (valueType.nodeType === "list") {
        return `list<${formatParameterType(valueType.itemType as ParameterType)}>`;
    }
    return "any";
};

function SchemaRow({
    field,
    entry,
    onRename,
    onSetEntry,
    onRemove,
    teams,
    entities,
    teamId,
}: {
    field: string;
    entry: SchemaEntry;
    onRename: (next: string) => void;
    onSetEntry: (next: SchemaEntry) => void;
    onRemove: () => void;
    teams: TeamNode[];
    entities: EntityNode[];
    teamId: string;
}) {
    const { setDragged } = useValueDrop();
    const [editing, setEditing] = useState(false);
    const [draftName, setDraftName] = useState(field);

    const finishRename = () => {
        const next = draftName.trim() || field;
        if (next !== field) onRename(next);
        setEditing(false);
    };

    const dragValue: Variable = {
        nodeType: "variable",
        ownerNodeId: teamId,
        variableId: field,
        isSpawn: false,
        isLiteral: false,
    };

    return (
        <div 
            className="flex items-start gap-2 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 group min-w-0 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all"
            draggable={!editing}
            onDragStart={(e) => {
                if (editing) {
                    e.preventDefault();
                    return;
                }
                e.dataTransfer.effectAllowed = "copy";
                e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(dragValue));
                e.dataTransfer.setData("text/plain", JSON.stringify(dragValue));
                setDragged({ expr: dragValue, mode: "copy" });
            }}
            onDragEnd={() => setDragged(null)}
        >
            <div className="shrink-0 text-slate-300 mt-1 group-hover:text-slate-400 dark:group-hover:text-slate-500 transition-colors cursor-grab active:cursor-grabbing">
                <GripVertical size={16} />
            </div>

            <div className="flex-1 flex flex-col min-w-0">
                <div className="flex items-center gap-2 min-w-0 mb-0.5">
                    {editing ? (
                        <input
                            autoFocus
                            className="bg-transparent outline-none font-bold text-sm min-w-[80px] border-b-2 border-purple-500 px-0.5 text-slate-900 dark:text-slate-100"
                            style={{ width: `${Math.max(draftName.length, 6)}ch` }}
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            onBlur={finishRename}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    finishRename();
                                }
                                if (e.key === "Escape") {
                                    e.preventDefault();
                                    setEditing(false);
                                    setDraftName(field);
                                }
                            }}
                            onClick={(e) => e.stopPropagation()}
                        />
                    ) : (
                        <span 
                            onClick={() => setEditing(true)} 
                            className="cursor-text font-bold text-sm text-slate-900 dark:text-slate-100 hover:text-purple-500 transition-colors truncate"
                        >
                            {field}
                        </span>
                    )}
                </div>
                
                <input 
                    className="text-[11px] bg-transparent outline-none border-none text-slate-500 dark:text-slate-400 placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:placeholder:text-slate-400 dark:focus:placeholder:text-slate-500 transition-colors w-full"
                    placeholder="Describe what this team property is for..."
                    value={entry.description ?? ""}
                    onChange={(e) => onSetEntry({ ...entry, description: e.target.value })}
                    onBlur={() => onSetEntry({ ...entry, description: entry.description?.trim() })}
                    onClick={(e) => e.stopPropagation()}
                />
            </div>

            <div className="flex items-center gap-1.5 shrink-0 ml-2">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            className="bg-slate-100 dark:bg-slate-800 text-[10px] rounded-full px-3 py-1 border border-slate-200 dark:border-slate-700 outline-none text-slate-600 dark:text-slate-300 flex items-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                        >
                            <span className="uppercase font-bold tracking-wider">{formatParameterType(entry.type)}</span>
                            <ChevronDown className="w-3 h-3 text-slate-400" />
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="dark:bg-m-black dark:text-m-white" align="end">
                        {allowedTypes.map((t) => {
                            if (t === "team") {
                                return (
                                    <DropdownMenuSub key="team">
                                        <DropdownMenuSubTrigger className="px-2 py-2">
                                            <TeamTemplateComponent />
                                        </DropdownMenuSubTrigger>
                                        <DropdownMenuSubContent className="dark:bg-m-black dark:text-m-white">
                                            <DropdownMenuItem className="px-2 py-2" onSelect={() => onSetEntry({ ...entry, type: "team", id: null })}>
                                                <TeamTemplateComponent label="Any Team" variant="any" />
                                            </DropdownMenuItem>
                                            {teams.map((team) => (
                                                <DropdownMenuItem
                                                    key={team.id}
                                                    className="px-2 py-2"
                                                    onSelect={() => onSetEntry({ ...entry, type: "team", id: team.id })}
                                                >
                                                    <TeamTemplateComponent label={team.node.name} variant="specific" />
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuSubContent>
                                    </DropdownMenuSub>
                                );
                            }

                            if (t === "entity") {
                                return (
                                    <DropdownMenuSub key="entity">
                                        <DropdownMenuSubTrigger className="px-2 py-2">
                                            <EntityComponent />
                                        </DropdownMenuSubTrigger>
                                        <DropdownMenuSubContent className="dark:bg-m-black dark:text-m-white">
                                            <DropdownMenuItem className="px-2 py-2" onSelect={() => onSetEntry({ ...entry, type: "entity", id: null })}>
                                                <EntityComponent label="Any Entity" variant="any" />
                                            </DropdownMenuItem>
                                            {entities.map((obj) => (
                                                <DropdownMenuItem
                                                    key={obj.id}
                                                    className="px-2 py-2"
                                                    onSelect={() => onSetEntry({ ...entry, type: "entity", id: obj.id })}
                                                >
                                                    <EntityComponent label={obj.node.name} variant="specific" />
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuSubContent>
                                    </DropdownMenuSub>
                                );
                            }

                            return (
                                <DropdownMenuItem
                                    key={t}
                                    className="px-2 py-2"
                                    onSelect={() => onSetEntry({ ...entry, type: t, id: null })}
                                >
                                    <span className="uppercase text-xs font-bold px-2 py-1">{t}</span>
                                </DropdownMenuItem>
                            );
                        })}
                    </DropdownMenuContent>
                </DropdownMenu>

                <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={onRemove} 
                    className="h-8 w-8 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 opacity-0 group-hover:opacity-100 transition-all shrink-0"
                    aria-label="Remove field"
                >
                    <Trash2 className="w-4 h-4" />
                </Button>
            </div>
        </div>
    );
}

export default function TeamsTab({ teams, activeSubcategoryId }: Props) {
    const { state, editor } = useEditor();
    const control = useControl();
    const entities = useMemo(() => Object.values(state.nodes).filter((n): n is EntityNode => n?.nodeType === "entity"), [state.nodes]);

    const selectedId = activeSubcategoryId && activeSubcategoryId !== "" ? activeSubcategoryId : undefined;
    const selectedTeam = teams.find((t) => t.id === selectedId);

    const addField = (team: TeamNode) => {
        const schema = { ...(team.node.schema ?? {}) } as Record<string, SchemaEntry>;
        let idx = 1;
        let candidate = `field${idx}`;
        while (schema[candidate]) {
            idx += 1;
            candidate = `field${idx}`;
        }
        const next = { ...schema, [candidate]: { type: "number", id: null, description: "" } satisfies SchemaEntry };
        editor.updateNode(team.id, { node: { schema: next } });
    };

    const removeField = (team: TeamNode, field: string) => {
        editor.updateNode(team.id, { node: { schema: { [field]: undefined } } });
    };

    const renameField = (team: TeamNode, field: string, nextField: string) => {
        if (!nextField || nextField === field) return;
        const schema = team.node.schema ?? {};
        if (schema[nextField]) return;
        const prev = schema[field];
        if (!prev) return;
        editor.updateNode(team.id, { 
            node: { 
                schema: { 
                    [field]: undefined,
                    [nextField]: prev 
                } 
            } 
        });
    };

    const setEntry = (team: TeamNode, field: string, nextEntry: SchemaEntry) => {
        const schema = { ...(team.node.schema ?? {}) } as Record<string, SchemaEntry>;
        if (!schema[field]) return;
        schema[field] = nextEntry;
        editor.updateNode(team.id, { node: { schema } });
    };

    return (
        <div className="h-full flex flex-col bg-slate-50/30 dark:bg-transparent">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Team Data</div>
                        <div className="text-sm text-slate-700 dark:text-slate-300">
                            Store information into each team, like their{" "}
                            <span className="text-purple-500 font-medium">Total Kills</span>,{" "}
                            <span className="text-emerald-500 font-medium">Captured Flags</span>, or{" "}
                            <span className="text-blue-500 font-medium">Lives Left</span>.
                        </div>
                    </div>
                </div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-5 space-y-6">
                    {teams.length === 0 ? (
                        <div className="rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-10 text-center bg-white dark:bg-slate-900/50">
                            <Info className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">No teams found</div>
                            <p className="text-xs text-slate-500 max-w-[200px] mx-auto">
                                Add a Team node to your workspace to start managing team information.
                            </p>
                        </div>
                    ) : selectedTeam ? (
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/20">
                                <div>
                                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">Properties</div>
                                    <div className="text-[10px] text-slate-500 uppercase tracking-tight">For {selectedTeam.node.name}</div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button variant="ghost" size="sm" onClick={() => control.selectSubcategory("")} className="text-slate-500 hover:text-slate-900 dark:hover:text-slate-100">
                                        <ArrowLeft className="w-4 h-4 mr-1" />
                                        Back
                                    </Button>
                                    <Button 
                                        size="sm" 
                                        onClick={() => addField(selectedTeam)}
                                        className="bg-purple-600 hover:bg-purple-700 text-white border-none rounded-full px-4"
                                    >
                                        <Plus className="w-4 h-4 mr-1.5" />
                                        Add Data
                                    </Button>
                                </div>
                            </div>
                            <div className="p-2 space-y-1">
                                {Object.entries(selectedTeam.node.schema ?? {}).length === 0 ? (
                                    <div className="py-10 text-center">
                                        <p className="text-xs text-slate-400 italic">
                                            Click &quot;Add Data&quot; to start storing team information!
                                        </p>
                                    </div>
                                ) : (
                                    Object.entries(selectedTeam.node.schema ?? {}).map(([field, entry]) => (
                                        <SchemaRow
                                            key={field}
                                            field={field}
                                            entry={entry}
                                            onRename={(next) => renameField(selectedTeam, field, next)}
                                            onSetEntry={(next) => setEntry(selectedTeam, field, next)}
                                            onRemove={() => removeField(selectedTeam, field)}
                                            teams={teams}
                                            entities={entities}
                                            teamId={selectedTeam.id}
                                        />
                                    ))
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3">
                            {teams.map((team) => (
                                <button
                                    key={team.id}
                                    className="group w-full text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm hover:border-purple-500 transition-all hover:shadow-md"
                                    onClick={() => control.selectSubcategory(team.id)}
                                >
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-purple-600 transition-colors">{team.node.name}</div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                {Object.keys(team.node.schema ?? {}).length} properties defined
                                            </div>
                                        </div>
                                        <div className="w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center group-hover:bg-purple-50 dark:group-hover:bg-purple-900/30 transition-colors">
                                            <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-purple-500 -rotate-90" />
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}
