"use client";

import { useMemo } from "react";
import { Workflow, Variable, SquareFunction, User, Users, Shapes } from "lucide-react";
import CategorySelector from "./category";
import WorkflowTemplatePanel from "./workflowtemplatepanel";
import { useEditor } from "../reducer/provider";
import { ControlProvider, type ControlCategory } from "./reducer";
import type { WorkspaceNode } from "../reducer/types";

type TeamNode = WorkspaceNode<"team">;
type ObjectNode = WorkspaceNode<"object">;

function buildCategories(teams: TeamNode[], objects: ObjectNode[]): ControlCategory[] {
    return [
        {
            id: "control",
            label: "Control",
            icon: Workflow,
            subcategories: [
                { id: "events", label: "Events", color: "bg-purple-500" },
                { id: "conditions", label: "Conditions", color: "bg-pink-500" },
                { id: "loops", label: "Loops", color: "bg-red-500" },
            ],
        },
        {
            id: "values",
            label: "Values",
            icon: Variable,
            subcategories: [
                { id: "booleans", label: "Booleans", color: "bg-sky-500" },
                { id: "numbers", label: "Numbers", color: "bg-sky-500" },
                { id: "strings", label: "Strings", color: "bg-sky-500" },
                { id: "lists", label: "Lists", color: "bg-sky-500" },
            ],
        },
        {
            id: "methods",
            label: "Methods",
            icon: SquareFunction,
            subcategories: [],
        },
        {
            id: "client",
            label: "Client",
            icon: User,
            subcategories: [],
        },
        {
            id: "teams",
            label: "Teams",
            icon: Users,
            subcategories: teams.map((team) => ({
                id: team.nodeId,
                label: team.nodeName || "Team",
                color: "bg-emerald-500",
            })),
        },
        {
            id: "objects",
            label: "Objects",
            icon: Shapes,
            subcategories: objects.map((obj) => ({
                id: obj.nodeId,
                label: obj.nodeName || "Object",
                color: "bg-amber-500",
            })),
        },
    ];
}

export default function ControlPanel() {
    const { state } = useEditor();

    const teams = useMemo(
        () => Object.values(state.nodes).filter((n) => n.nodeType === "team") as TeamNode[],
        [state.nodes]
    );
    const objects = useMemo(
        () => Object.values(state.nodes).filter((n) => n.nodeType === "object") as ObjectNode[],
        [state.nodes]
    );

    const categories = useMemo(() => buildCategories(teams, objects), [teams, objects]);

    return (
        <ControlProvider categories={categories}>
            <div className="flex h-full w-full">
                <CategorySelector />
                <div id="modal-panel" className="flex-1 min-h-0 bg-m-white dark:bg-slate-900 overflow-hidden border-l border-slate-200 dark:border-slate-800">
                    <WorkflowTemplatePanel teams={teams} objects={objects} />
                </div>
            </div>
        </ControlProvider>
    );
}