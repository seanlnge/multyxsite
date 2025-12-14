"use client";

import { useMemo, useState } from "react";
import { Plus, ArrowLeft, Trash2 } from "lucide-react";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { useEditor } from "../../reducer/provider";
import { useControl } from "../reducer";
import type { WorkspaceNode, ValueType } from "../../reducer/types";
import { NumberTemplateComponent } from "@edit/graphview/nodes/parameters/numbers";
import { StringTemplateComponent } from "@edit/graphview/nodes/parameters/strings";
import { BooleanTemplateComponent } from "@edit/graphview/nodes/parameters/booleans";
import { PlayerTemplateComponent } from "@edit/graphview/nodes/parameters/player";
import { AgentTemplateComponent } from "@edit/graphview/nodes/parameters/agent";
import { TeamTemplateComponent } from "@edit/graphview/nodes/parameters/team";
import { ObjectTemplateComponent } from "@edit/graphview/nodes/parameters/object";

type TeamNode = WorkspaceNode<"team">;
type ObjectNode = WorkspaceNode<"object">;
type SchemaEntry = TeamNode["node"]["schema"][string];

type Props = {
    teams: TeamNode[];
    activeSubcategoryId?: string;
};

const allowedTypes: ValueType[] = ["number", "string", "boolean", "player", "agent", "team", "object"];

function TypeBadge({ entry, teams, objects }: { entry: SchemaEntry; teams: TeamNode[]; objects: ObjectNode[] }) {
    const teamName = entry.type === "team" ? teams.find((t) => t.nodeId === entry.id)?.nodeName : undefined;
    const objectName = entry.type === "object" ? objects.find((o) => o.nodeId === entry.id)?.nodeName : undefined;

    switch (entry.type) {
        case "number":
            return <NumberTemplateComponent />;
        case "string":
            return <StringTemplateComponent />;
        case "boolean":
            return <BooleanTemplateComponent />;
        case "player":
            return <PlayerTemplateComponent />;
        case "agent":
            return <AgentTemplateComponent />;
        case "team":
            return <TeamTemplateComponent label={teamName} variant={entry.id ? "specific" : "any"} />;
        case "object":
            return <ObjectTemplateComponent label={objectName} variant={entry.id ? "specific" : "any"} />;
        default:
            return null;
    }
}

function SchemaRow({
    field,
    entry,
    onRename,
    onChangeType,
    onChangeSpecific,
    onRemove,
    teams,
    objects,
}: {
    field: string;
    entry: SchemaEntry;
    onRename: (next: string) => void;
    onChangeType: (next: ValueType) => void;
    onChangeSpecific: (nextId: string | null) => void;
    onRemove: () => void;
    teams: TeamNode[];
    objects: ObjectNode[];
}) {
    const [editing, setEditing] = useState(false);
    const [draftName, setDraftName] = useState(field);

    const finishRename = () => {
        const next = draftName.trim() || field;
        if (next !== field) onRename(next);
        setEditing(false);
    };

    return (
        <div className="flex items-center gap-3 rounded-md border border-slate-200 dark:border-slate-800 p-3">
            <div className="w-1/3">
                {editing ? (
                    <Input
                        autoFocus
                        defaultValue={field}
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
                    />
                ) : (
                    <button className="text-left w-full text-sm font-medium text-slate-800 dark:text-slate-100" onClick={() => setEditing(true)}>
                        {field}
                    </button>
                )}
            </div>
            <div className="flex-1 flex items-center gap-2">
                <Select value={entry.type} onValueChange={(v) => onChangeType(v as ValueType)}>
                    <SelectTrigger className="min-w-[140px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="dark:bg-m-black dark:text-m-white">
                        {allowedTypes.map((t) => (
                            <SelectItem key={t} value={t}>
                                <div className="flex items-center gap-2">
                                    <TypeBadge entry={{ ...entry, type: t } as SchemaEntry} teams={teams} objects={objects} />
                                    <span className="capitalize text-sm">{t}</span>
                                </div>
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {(entry.type === "team" || entry.type === "object") && (
                    <Select value={entry.id ?? "any"} onValueChange={(v) => onChangeSpecific(v === "any" ? null : v)}>
                        <SelectTrigger className="min-w-[160px]">
                            <SelectValue placeholder={entry.type === "team" ? "Any Team" : "Any Object"} />
                        </SelectTrigger>
                        <SelectContent className="dark:bg-m-black dark:text-m-white">
                            <SelectItem value="any">Any {entry.type === "team" ? "Team" : "Object"}</SelectItem>
                            {(entry.type === "team" ? teams : objects).map((n) => (
                                <SelectItem key={n.nodeId} value={n.nodeId}>
                                    {n.nodeName}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                )}

                <TypeBadge entry={entry} teams={teams} objects={objects} />
            </div>
            <Button variant="ghost" size="icon" onClick={onRemove} aria-label="Remove field">
                <Trash2 className="w-4 h-4" />
            </Button>
        </div>
    );
}

export default function TeamsTab({ teams, activeSubcategoryId }: Props) {
    const { state, editor } = useEditor();
    const control = useControl();
    const objects = useMemo(() => Object.values(state.nodes).filter((n) => n.nodeType === "object") as ObjectNode[], [state.nodes]);

    const selectedId = activeSubcategoryId && activeSubcategoryId !== "" ? activeSubcategoryId : undefined;
    const selectedTeam = teams.find((t) => t.nodeId === selectedId);

    const addField = (team: TeamNode) => {
        const schema = team.node.schema ?? {};
        let idx = 1;
        let candidate = `field${idx}`;
        while (schema[candidate]) {
            idx += 1;
            candidate = `field${idx}`;
        }
        const next = { ...schema, [candidate]: { type: "number" as ValueType, id: null } };
        editor.updateNode(team.nodeId, { node: { schema: next } as never });
    };

    const removeField = (team: TeamNode, field: string) => {
        const schema = { ...(team.node.schema ?? {}) };
        delete schema[field];
        editor.updateNode(team.nodeId, { node: { schema } as never });
    };

    const renameField = (team: TeamNode, field: string, nextField: string) => {
        if (!nextField || nextField === field) return;
        const schema = { ...(team.node.schema ?? {}) };
        if (schema[nextField]) return;
        schema[nextField] = schema[field];
        delete schema[field];
        editor.updateNode(team.nodeId, { node: { schema } as never });
    };

    const changeType = (team: TeamNode, field: string, type: ValueType) => {
        const schema = { ...(team.node.schema ?? {}) };
        const current = schema[field];
        if (!current) return;
        schema[field] = { type, id: type === "team" || type === "object" ? null : null };
        editor.updateNode(team.nodeId, { node: { schema } as never });
    };

    const changeSpecific = (team: TeamNode, field: string, id: string | null) => {
        const schema = { ...(team.node.schema ?? {}) };
        const current = schema[field];
        if (!current) return;
        schema[field] = { ...current, id };
        editor.updateNode(team.nodeId, { node: { schema } as never });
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
                                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{selectedTeam.nodeName}</div>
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
                                            onChangeType={(next) => changeType(selectedTeam, field, next)}
                                            onChangeSpecific={(nextId) => changeSpecific(selectedTeam, field, nextId)}
                                            onRemove={() => removeField(selectedTeam, field)}
                                            teams={teams}
                                            objects={objects}
                                        />
                                    ))
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {teams.map((team) => (
                                <button
                                    key={team.nodeId}
                                    className="w-full text-left rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 shadow-xs hover:border-m-accent transition"
                                    onClick={() => control.selectSubcategory(team.nodeId)}
                                >
                                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{team.nodeName}</div>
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