"use client";

import { useMemo } from "react";
import { Workflow, Variable, User, Users, Shapes, LayoutGrid, Globe } from "lucide-react";
import CategorySelector from "./category";
import WorkflowItemPanel from "./workflowitempanel";
import { useEditor } from "../reducer/provider";
import { ControlProvider, type ControlCategory } from "./reducer";
import { OperationVariants, ValueParameterInfo, type ValueType, type WorkspaceNode } from "../reducer/types";

type TeamNode = WorkspaceNode<"team">;
type EntityNode = WorkspaceNode<"entity">;

const subcategoryLabels: Record<string, string> = {
    boolean: "Booleans",
    number: "Numbers",
    string: "Strings",
    list: "Lists",
    vector: "Vectors",
};

function titleize(s: string) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

function buildCategories(teams: TeamNode[], entities: EntityNode[]): ControlCategory[] {
    const operationsSubcategories = [
        ...Object.entries(OperationVariants)
            .filter(([_, ops]) => ops.length > 0)
            .map(([type, _]) => ({
                id: type,
                label: subcategoryLabels[type] ?? titleize(type),
                color: ValueParameterInfo[type as ValueType].bgColor,
            })),
        { id: "list", label: "Lists", color: ValueParameterInfo.list.bgColor },
    ];

    return [
        {
            id: "workflow",
            label: "Workflow",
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
            subcategories: operationsSubcategories,
        },
        {
            id: "player",
            label: "Player",
            icon: User,
            subcategories: [],
        },
        {
            id: "teams",
            label: "Teams",
            icon: Users,
            subcategories: [],
        },
        {
            id: "variables",
            label: "Globals",
            icon: Globe,
            subcategories: [],
        },
        {
            id: "entities",
            label: "Entities",
            icon: Shapes,
            subcategories: entities.map((obj) => ({
                id: obj.id,
                label: obj.node.name,
                color: "bg-amber-500",
            })),
        },
        {
            id: "presets",
            label: "Presets",
            icon: LayoutGrid,
            subcategories: [],
        },
    ];
}

export default function ControlPanel() {
    const { state } = useEditor();

    const teams = useMemo(
        () => Object.values(state.nodes).filter((n): n is TeamNode => n?.nodeType === "team"),
        [state.nodes]
    );
    const entities = useMemo(
        () => Object.values(state.nodes).filter((n): n is EntityNode => n?.nodeType === "entity"),
        [state.nodes]
    );

    const categories = useMemo(() => buildCategories(teams, entities), [teams, entities]);

    return (
        <ControlProvider categories={categories}>
            <div className="flex h-full w-full">
                <CategorySelector />
                <div id="modal-panel" className="flex-1 min-h-0 bg-m-white dark:bg-slate-900 overflow-hidden border-l border-slate-200 dark:border-slate-800">
                    <WorkflowItemPanel teams={teams} entities={entities} />
                </div>
            </div>
        </ControlProvider>
    );
}