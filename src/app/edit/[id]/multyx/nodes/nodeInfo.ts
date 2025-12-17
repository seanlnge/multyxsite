import {
    Braces,
    Repeat,
    Box,
    DiamondMinus,
    ListEnd,
    Shapes,
    Sparkles,
    SlidersHorizontal,
    Repeat2,
    MoreHorizontal,
    Users,
} from "lucide-react";
import type { WorkflowNodeType, WorkspaceNodeType, NodeTabType, WorkflowTypeParameterMapType } from "../reducer/types";

export interface NodeInfo {
    label: string;
    shortDescription: string;
    longDescription: string;
    icon: typeof Box;
    nodeTab: NodeTabType;
    borderColor: string; // Tailwind class
    bgColor: string; // Tailwind class
    textColor: string; // Tailwind class
    hexColor: string; // Hex color for edges
    iconColor?: string; // Tailwind class for icon color (used in nodes),
    actions?: string[];
}

export const NODE_TABS: Record<NodeTabType, { label: string; color: string; textColor: string; icon: typeof Box }> = {
    events: {
        label: "Events",
        color: "bg-fuchsia-500",
        textColor: "text-fuchsia-50",
        icon: Sparkles,
    },
    control: {
        label: "Control",
        color: "bg-sky-500",
        textColor: "text-white",
        icon: SlidersHorizontal,
    },
    loops: {
        label: "Loops",
        color: "bg-emerald-500",
        textColor: "text-white",
        icon: Repeat2,
    },
    other: {
        label: "Other",
        color: "bg-slate-500",
        textColor: "text-white",
        icon: MoreHorizontal,
    },
    objects: {
        label: "Objects",
        color: "bg-amber-500",
        textColor: "text-white",
        icon: Shapes,
    },
};

export const NODE_INFO: Record<WorkspaceNodeType, NodeInfo> = {
    /* Basis Nodes */
    team: {
        label: "Team",
        shortDescription: "Group of clients",
        longDescription: "A team node represents a group of clients that can be managed together",
        icon: Users,
        nodeTab: "objects",
        borderColor: "border-emerald-500",
        bgColor: "bg-emerald-500",
        textColor: "text-emerald-500",
        hexColor: "#10b981",
        iconColor: "text-emerald-200",
        actions: ["addClient", "removeClient", "addPublic", "removePublic", "getClient"]
    },
    player: {
        label: "Player",
        shortDescription: "Player representation",
        longDescription: "A player node represents an individual user in the system",
        icon: Users,
        nodeTab: "objects",
        borderColor: "border-cyan-500",
        bgColor: "bg-cyan-500",
        textColor: "text-cyan-500",
        hexColor: "#06b6d4",
        iconColor: "text-cyan-200",
        actions: ["send"]
    },
    object: {
        label: "Object",
        shortDescription: "Structured data with lifecycle",
        longDescription: "An object node defines structured data, display info, lifecycle code, and methods",
        icon: Shapes,
        nodeTab: "objects",
        borderColor: "border-amber-600",
        bgColor: "bg-amber-600",
        textColor: "text-amber-600",
        hexColor: "#d97706",
        iconColor: "text-amber-200",
        actions: ["create", "destroy"]
    },

    /* Workflow Nodes */

    workflow: {
        label: "Workflow",
        shortDescription: "Workflow AST head",
        longDescription: "A workflow node stores the head of workflow.",
        icon: ListEnd,
        nodeTab: "events",
        borderColor: "border-fuchsia-500",
        bgColor: "bg-fuchsia-500",
        textColor: "text-fuchsia-500",
        hexColor: "#d946ef",
        iconColor: "text-fuchsia-200"
    },
};


export type WorkflowInfo<T extends WorkflowNodeType = WorkflowNodeType> = {
    label: string;

    parameters: WorkflowTypeParameterMapType[T];
    /**
     * The string that is visible in the node.
     * List to be joined into <span> or <ValueComponent> tags.
     * Number represents nth parameter
     * E.g. ["When", 0, "is true"] displays "When <ValueComponent parameter={node.parameters[0]}> is true"
     */
    visibleString: (string | number)[];
    shortDescription: string;
    longDescription: string;
    icon: typeof Box;
    nodeTab: NodeTabType;
    borderColor: string; // Tailwind class
    bgColor: string; // Tailwind class
    textColor: string; // Tailwind class
};

/**
 * Workflow AST node info (keyed by `WorkflowNode.type`).
 *
 * Note: Workflow steps are not workspace nodes (their `nodeType` is always `"workflow"` at the workspace level).
 * This map lets the UI distinguish between workflow step types like `"trigger" | "if" | "loop"`.
 */
export const WORKFLOW_TYPE_INFO: { [K in WorkflowNodeType]: WorkflowInfo<K> } = {
    trigger: {
        label: "Trigger",
        parameters: ["boolean"],
        visibleString: ["When", 0, "is true"],
        shortDescription: "Starts a workflow",
        longDescription: "A trigger starts executing the workflow AST when its condition evaluates true.",
        icon: Sparkles,
        nodeTab: "events",
        borderColor: "border-fuchsia-500",
        bgColor: "bg-fuchsia-500",
        textColor: "text-fuchsia-500",
    },
    if: {
        label: "If",
        parameters: ["boolean"],
        visibleString: ["If", 0],
        shortDescription: "Conditional branch",
        longDescription: "Executes its body when the condition is true, then continues with the next step in its parent list.",
        icon: DiamondMinus,
        nodeTab: "control",
        borderColor: "border-sky-500",
        bgColor: "bg-sky-500",
        textColor: "text-sky-500",
    },
    loop: {
        label: "Loop",
        parameters: ["number"],
        visibleString: ["Loop", 0, "times"],
        shortDescription: "Repeats work",
        longDescription: "Repeats its body a number of times, then continues with the next step in its parent list.",
        icon: Repeat2,
        nodeTab: "loops",
        borderColor: "border-emerald-500",
        bgColor: "bg-emerald-500",
        textColor: "text-emerald-500",
    },
};

export function getWorkflowTypeInfo(type: WorkflowNodeType) {
    return WORKFLOW_TYPE_INFO[type];
}

// Helper functions to get node info
export function getNodeInfo(nodeType: WorkspaceNodeType): NodeInfo {
    return NODE_INFO[nodeType];
}

// Get icon component
export function getNodeIcon(nodeType: WorkspaceNodeType) {
    return NODE_INFO[nodeType]?.icon;
}

// Get colors
export function getNodeBorderColor(nodeType: WorkspaceNodeType): string {
    return NODE_INFO[nodeType]?.borderColor || "border-gray-500";
}

export function getNodeBgColor(nodeType: WorkspaceNodeType): string {
    return NODE_INFO[nodeType]?.bgColor || "bg-gray-500/50";
}

export function getNodeTextColor(nodeType: WorkspaceNodeType): string {
    return NODE_INFO[nodeType]?.textColor || "text-gray-500";
}

export function getNodeHexColor(nodeType: WorkspaceNodeType): string {
    return NODE_INFO[nodeType]?.hexColor || "#6366f1";
}

// Get all workflow node types for create menu
export const WORKFLOW_NODE_TYPES_FOR_CREATE: WorkflowNodeType[] = [
    "loop",
    "if",
];

// Get all basis node types for create menu (only ones that have actions or special handling)
export const BASIS_NODE_TYPES_FOR_CREATE: ("team" | "object" | "player")[] = [
    "team",
    "object",
    "player"
];
