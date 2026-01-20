"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Plus, Trash2, GripVertical, Info } from "lucide-react";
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
import type { WorkspaceNode, ParameterType, Variable } from "../../reducer/types";
import { TeamTemplateComponent } from "~/app/edit/[id]/multyx/graphview/components/parameters/team";
import { EntityComponent } from "~/app/edit/[id]/multyx/graphview/components/parameters/entity";
import { MULTYX_VALUE_MIME, useValueDrop } from "../../graphview/components/parameters/valuedrop";

type PlayerNode = WorkspaceNode<"player">;
type TeamNode = WorkspaceNode<"team">;
type EntityNode = WorkspaceNode<"entity">;

type SchemaEntry = { type: ParameterType; id?: string | null | undefined; description?: string };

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
    playerId,
}: {
    field: string;
    entry: SchemaEntry;
    onRename: (next: string) => void;
    onSetEntry: (next: SchemaEntry) => void;
    onRemove: () => void;
    teams: TeamNode[];
    entities: EntityNode[];
    playerId: string;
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
        ownerNodeId: playerId,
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
                            className="bg-transparent outline-none font-bold text-sm min-w-[80px] border-b-2 border-blue-500 px-0.5 text-slate-900 dark:text-slate-100"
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
                            className="cursor-text font-bold text-sm text-slate-900 dark:text-slate-100 hover:text-blue-500 transition-colors truncate"
                        >
                            {field}
                        </span>
                    )}
                </div>
                
                <input 
                    className="text-[11px] bg-transparent outline-none border-none text-slate-500 dark:text-slate-400 placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:placeholder:text-slate-400 dark:focus:placeholder:text-slate-500 transition-colors w-full"
                    placeholder="Describe what this is for..."
                    defaultValue={entry.description ?? ""}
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
                                            <DropdownMenuItem
                                                className="px-2 py-2"
                                                onSelect={() => onSetEntry({ ...entry, type: "team", id: null })}
                                            >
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
                                            <DropdownMenuItem
                                                className="px-2 py-2"
                                                onSelect={() => onSetEntry({ ...entry, type: "entity", id: null })}
                                            >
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

export default function PlayerTab() {
    const { state, editor } = useEditor();
    const players = useMemo(() => Object.values(state.nodes).filter((n): n is PlayerNode => n?.nodeType === "player"), [state.nodes]);
    const teams = useMemo(() => Object.values(state.nodes).filter((n): n is TeamNode => n?.nodeType === "team"), [state.nodes]);
    const entities = useMemo(() => Object.values(state.nodes).filter((n): n is EntityNode => n?.nodeType === "entity"), [state.nodes]);

    const addField = (player: PlayerNode) => {
        const schema = { ...(player.node.schema ?? {}) } as Record<string, SchemaEntry>;
        let idx = 1;
        let candidate = `field${idx}`;
        while (schema[candidate]) {
            idx += 1;
            candidate = `field${idx}`;
        }
        const next = { ...schema, [candidate]: { type: "number", id: null, description: "" } satisfies SchemaEntry };
        editor.updateNode(player.id, { node: { schema: next } });
    };

    const removeField = (player: PlayerNode, field: string) => {
        editor.updateNode(player.id, { node: { schema: { [field]: undefined } } });
    };

    const renameField = (player: PlayerNode, field: string, nextField: string) => {
        if (!nextField || nextField === field) return;
        const schema = player.node.schema ?? {};
        if (schema[nextField]) return; // avoid collision
        const prev = schema[field];
        if (!prev) return;
        editor.updateNode(player.id, { 
            node: { 
                schema: { 
                    [field]: undefined,
                    [nextField]: prev 
                } 
            } 
        });
    };

    const setEntry = (player: PlayerNode, field: string, nextEntry: SchemaEntry) => {
        const schema = { ...(player.node.schema ?? {}) } as Record<string, SchemaEntry>;
        if (!schema[field]) return;
        schema[field] = nextEntry;
        editor.updateNode(player.id, { node: { schema } });
    };

    return (
        <div className="h-full flex flex-col bg-slate-50/30 dark:bg-transparent">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Player Data</div>
                        <div className="text-sm text-slate-700 dark:text-slate-300">
                            Store information into each player, like their{" "}
                            <span className="text-blue-500 font-medium">Score</span>,{" "}
                            <span className="text-emerald-500 font-medium">Health</span>, or{" "}
                            <span className="text-purple-500 font-medium">Gold</span>.
                        </div>
                    </div>
                </div>
            </div>

            <ScrollArea className="flex-1">
                <div className="p-5 space-y-6">
                    {players.length === 0 ? (
                        <div className="rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-10 text-center bg-white dark:bg-slate-900/50">
                            <Info className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">No players found</div>
                            <p className="text-xs text-slate-500 max-w-[200px] mx-auto">
                                Add a Player node to your workspace to start managing player information.
                            </p>
                        </div>
                    ) : (
                        players.map((player) => {
                            const schemaEntries = Object.entries(player.node.schema ?? {});
                            return (
                                <div key={player.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                                    <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/20">
                                        <div>
                                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">Properties</div>
                                            <div className="text-[10px] text-slate-500 uppercase tracking-tight">For {player.node.name}</div>
                                        </div>
                                        <Button 
                                            size="sm" 
                                            onClick={() => addField(player)}
                                            className="bg-blue-600 hover:bg-blue-700 text-white border-none rounded-full px-4"
                                        >
                                            <Plus className="w-4 h-4 mr-1.5" />
                                            Add Data
                                        </Button>
                                    </div>
                                    <div className="p-2 space-y-1">
                                        {schemaEntries.length === 0 ? (
                                            <div className="py-10 text-center">
                                                <p className="text-xs text-slate-400 italic">
                                                    Click &quot;Add Data&quot; to start storing information!
                                                </p>
                                            </div>
                                        ) : (
                                            schemaEntries.map(([field, entry]) => (
                                                <SchemaRow
                                                    key={field}
                                                    field={field}
                                                    entry={entry}
                                                    onRename={(next) => renameField(player, field, next)}
                                                    onSetEntry={(next) => setEntry(player, field, next)}
                                                    onRemove={() => removeField(player, field)}
                                                    teams={teams}
                                                    entities={entities}
                                                    playerId={player.id}
                                                />
                                            ))
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}
