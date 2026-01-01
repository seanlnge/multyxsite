"use client";

import { useMemo, useState } from "react";
import { Plus, ArrowLeft, Trash2, ChevronDown, GripVertical } from "lucide-react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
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
import type { WorkspaceNode, Value, Variable } from "../../reducer/types";
import { NumberTemplateComponent } from "~/app/edit/[id]/multyx/graphview/components/parameters/numbers";
import { StringTemplateComponent } from "~/app/edit/[id]/multyx/graphview/components/parameters/strings";
import { BooleanTemplateComponent } from "~/app/edit/[id]/multyx/graphview/components/parameters/booleans";
import { PlayerTemplateComponent } from "~/app/edit/[id]/multyx/graphview/components/parameters/player";
import { AgentTemplateComponent } from "~/app/edit/[id]/multyx/graphview/components/parameters/agent";
import { TeamTemplateComponent } from "~/app/edit/[id]/multyx/graphview/components/parameters/team";
import { TemplateComponent } from "~/app/edit/[id]/multyx/graphview/components/parameters/template";
import { MULTYX_VALUE_MIME, useValueDrop } from "../../graphview/components/parameters/valuedrop";

type TeamNode = WorkspaceNode<"team">;
type TemplateNode = WorkspaceNode<"template">;
type SchemaEntry = { type: Value["type"]; id?: string | null | undefined };

type Props = {
    teams: TeamNode[];
    activeSubcategoryId?: string;
};

const allowedTypes: SchemaEntry["type"][] = ["number", "string", "boolean", "player", "agent", "team", "template"];

function TypeBadge({ entry, teams, templates, label }: { entry: SchemaEntry; teams: TeamNode[]; templates: TemplateNode[]; label?: React.ReactNode }) {
    const teamName = entry.type === "team" ? teams.find((t) => t.id === entry.id)?.node.name : undefined;
    const templateName = entry.type === "template" ? templates.find((o) => o.id === entry.id)?.node.name : undefined;

    const displayLabel = label ?? (entry.type === "team" ? (teamName ?? "Team") : entry.type === "template" ? (templateName ?? "Template") : entry.type);

    switch (entry.type) {
        case "number":
            return <NumberTemplateComponent label={displayLabel} />;
        case "string":
            return <StringTemplateComponent label={displayLabel} />;
        case "boolean":
            return <BooleanTemplateComponent label={displayLabel} />;
        case "player":
            return <PlayerTemplateComponent label={displayLabel} />;
        case "agent":
            return <AgentTemplateComponent label={displayLabel} />;
        case "team":
            return <TeamTemplateComponent label={displayLabel} variant={entry.id ? "specific" : "any"} />;
        case "template":
            return <TemplateComponent label={displayLabel} variant={entry.id ? "specific" : "any"} />;
        default:
            return null;
    }
}

function SchemaRow({
    field,
    entry,
    onRename,
    onSetEntry,
    onRemove,
    teams,
    templates,
    teamId,
}: {
    field: string;
    entry: SchemaEntry;
    onRename: (next: string) => void;
    onSetEntry: (next: SchemaEntry) => void;
    onRemove: () => void;
    teams: TeamNode[];
    templates: TemplateNode[];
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
            className="flex items-center gap-1 p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 group min-w-0"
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
            <div className="shrink-0 text-slate-500 mr-1 group-hover:text-slate-300 transition-colors cursor-grab active:cursor-grabbing">
                <GripVertical size={12} />
            </div>

            <div className="flex-1 flex items-center gap-2 min-w-0">
                <div className="scale-75 origin-left shrink-0">
                    <TypeBadge 
                        entry={entry} 
                        teams={teams} 
                        templates={templates} 
                        label={editing ? (
                            <input
                                autoFocus
                                className="bg-transparent outline-hidden font-mono min-w-[60px] border-b border-white/20 focus:border-white/50 px-0.5 text-center"
                                style={{ width: `${Math.max(draftName.length, 4)}ch` }}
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
                            <span onClick={() => setEditing(true)} className="cursor-pointer">{field}</span>
                        )}
                    />
                </div>

                <div className="flex-1" />

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            className="bg-slate-800 text-[10px] rounded px-2 py-0.5 border-none outline-hidden text-slate-300 flex items-center gap-1 hover:bg-slate-700 transition-colors"
                        >
                            <span className="uppercase font-bold">{entry.type}</span>
                            <ChevronDown className="w-3 h-3 text-slate-500" />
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
                                            <DropdownMenuItem className="px-2 py-2" onSelect={() => onSetEntry({ type: "team", id: null })}>
                                                <TeamTemplateComponent label="Any Team" variant="any" />
                                            </DropdownMenuItem>
                                            {teams.map((team) => (
                                                <DropdownMenuItem
                                                    key={team.id}
                                                    className="px-2 py-2"
                                                    onSelect={() => onSetEntry({ type: "team", id: team.id })}
                                                >
                                                    <TeamTemplateComponent label={team.node.name} variant="specific" />
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuSubContent>
                                    </DropdownMenuSub>
                                );
                            }

                            if (t === "template") {
                                return (
                                    <DropdownMenuSub key="template">
                                        <DropdownMenuSubTrigger className="px-2 py-2">
                                            <TemplateComponent />
                                        </DropdownMenuSubTrigger>
                                        <DropdownMenuSubContent className="dark:bg-m-black dark:text-m-white">
                                            <DropdownMenuItem className="px-2 py-2" onSelect={() => onSetEntry({ type: "template", id: null })}>
                                                <TemplateComponent label="Any Template" variant="any" />
                                            </DropdownMenuItem>
                                            {templates.map((obj) => (
                                                <DropdownMenuItem
                                                    key={obj.id}
                                                    className="px-2 py-2"
                                                    onSelect={() => onSetEntry({ type: "template", id: obj.id })}
                                                >
                                                    <TemplateComponent label={obj.node.name} variant="specific" />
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
                                    onSelect={() => onSetEntry({ type: t, id: null } as SchemaEntry)}
                                >
                                    <TypeBadge entry={{ type: t, id: null } as SchemaEntry} teams={teams} templates={templates} />
                                </DropdownMenuItem>
                            );
                        })}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <Button 
                variant="ghost" 
                size="icon" 
                onClick={onRemove} 
                className="h-8 w-8 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                aria-label="Remove field"
            >
                <Trash2 className="w-4 h-4" />
            </Button>
        </div>
    );
}

export default function TeamsTab({ teams, activeSubcategoryId }: Props) {
    const { state, editor } = useEditor();
    const control = useControl();
    const templates = useMemo(() => Object.values(state.nodes).filter((n): n is TemplateNode => n?.nodeType === "template"), [state.nodes]);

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
        const next = { ...schema, [candidate]: { type: "number", id: null } satisfies SchemaEntry };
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
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Teams</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">Manage team schemas.</div>
            </div>
            <ScrollArea className="flex-1">
                <div className="p-4 space-y-4">
                    {teams.length === 0 ? (
                        <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-xs text-slate-500">
                            No teams yet. Add a Team basis node to populate this list.
                        </div>
                    ) : selectedTeam ? (
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                                <div>
                                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{selectedTeam.node.name}</div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400">Team Schema</div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button variant="ghost" size="sm" onClick={() => control.selectSubcategory("")}>
                                        <ArrowLeft className="w-4 h-4 mr-1" />
                                        Back to teams
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => addField(selectedTeam)}>
                                        <Plus className="w-4 h-4 mr-1" />
                                        Add field
                                    </Button>
                                </div>
                            </div>
                            <div className="p-4 space-y-3">
                                {Object.entries(selectedTeam.node.schema ?? {}).length === 0 ? (
                                    <div className="rounded-md border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 px-3 py-2 text-xs text-slate-500">
                                        No schema entries yet.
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
                                            templates={templates}
                                            teamId={selectedTeam.id}
                                        />
                                    ))
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {teams.map((team) => (
                                <button
                                    key={team.id}
                                    className="w-full text-left rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 shadow-xs hover:border-m-accent transition"
                                    onClick={() => control.selectSubcategory(team.id)}
                                >
                                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{team.node.name}</div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400">Schema fields: {Object.keys(team.node.schema ?? {}).length}</div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}