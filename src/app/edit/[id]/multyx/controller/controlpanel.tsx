"use client";

import { useMemo } from "react";
import { Workflow, Variable, User, Users, Shapes, LayoutGrid, Monitor } from "lucide-react";
import CategorySelector from "./category";
import WorkflowItemPanel from "./workflowitempanel";
import { useEditor } from "../reducer/provider";
import { ControlProvider, type ControlCategory } from "./reducer";
import { OperationVariants, ValueParameterInfo, WorkflowNodeCategoryList, type ValueType, type WorkspaceNode } from "../reducer/types";

type TeamNode = WorkspaceNode<"team">;
type EntityNode = WorkspaceNode<"entity">;
type UiNode = WorkspaceNode<"ui">;

const subcategoryLabels: Record<string, string> = {
    boolean: "Booleans",
    number: "Numbers",
    string: "Strings",
    list: "Lists",
    vector: "Vectors",
    events: "Events",
    conditions: "Conditions",
    loops: "Loops",
    functions: "Functions",
    entities: "Entities",
    variables: "Variables",
    camera: "Camera",
    ui: "UI",
};

const workflowSubcategoryColors: Record<string, string> = {
    events: "bg-purple-500",
    conditions: "bg-pink-500",
    loops: "bg-amber-500",
    functions: "bg-cyan-500",
    entities: "bg-emerald-500",
    variables: "bg-rose-500",
    camera: "bg-sky-500",
    ui: "bg-blue-500",
};

function titleize(s: string) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

function buildCategories(teams: TeamNode[], entities: EntityNode[], uiElements: UiNode[]): ControlCategory[] {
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
            color: "bg-blue-500",
            subcategories: WorkflowNodeCategoryList.map(cat => ({
                id: cat,
                label: subcategoryLabels[cat] ?? titleize(cat),
                color: workflowSubcategoryColors[cat] ?? "bg-slate-500",
            })),
        },
        {
            id: "values",
            label: "Values",
            icon: Variable,
            color: "bg-orange-500",
            subcategories: operationsSubcategories,
        },
        {
            id: "player",
            label: "Player",
            icon: User,
            color: "bg-purple-500",
            subcategories: [],
        },
        {
            id: "teams",
            label: "Teams",
            icon: Users,
            color: "bg-indigo-500",
            subcategories: [],
        },
        {
            id: "entities",
            label: "Entities",
            icon: Shapes,
            color: "bg-emerald-500",
            subcategories: entities.map((obj) => ({
                id: obj.id,
                label: obj.node.name,
                color: "bg-amber-500",
            })),
        },
        {
            id: "ui",
            label: "UI",
            icon: Monitor,
            color: "bg-blue-500",
            subcategories: uiElements.map((obj) => ({
                id: obj.id,
                label: obj.node.name,
                color: "bg-blue-500",
            })),
        },
        {
            id: "presets",
            label: "Presets",
            icon: LayoutGrid,
            color: "bg-slate-500",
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
    const uiElements = useMemo(
        () => Object.values(state.nodes).filter((n): n is UiNode => n?.nodeType === "ui"),
        [state.nodes]
    );

    const categories = useMemo(
        () => buildCategories(teams, entities, uiElements),
        [teams, entities, uiElements]
    );

    return (
        <ControlProvider categories={categories}>
            <div className="flex h-full w-full">
                <CategorySelector />
                <div id="modal-panel" className="flex-1 min-h-0 bg-m-white dark:bg-slate-900 overflow-hidden border-l border-slate-200 dark:border-slate-800">
                    <WorkflowItemPanel teams={teams} entities={entities} uiElements={uiElements} />
                </div>
            </div>
        </ControlProvider>
    );
}