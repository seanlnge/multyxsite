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
import type { WorkflowNodeType, WorkspaceNodeType, NodeTabType } from "../reducer/types";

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
    client: {
        label: "Client",
        shortDescription: "Client representation",
        longDescription: "A client node represents an individual user or client in the system",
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
    trigger: {
        label: "Trigger",
        shortDescription: "Start workflow when conditions met",
        longDescription: "A trigger node starts a workflow when certain conditions are met",
        icon: ListEnd,
        nodeTab: "events",
        borderColor: "border-fuchsia-500",
        bgColor: "bg-fuchsia-500",
        textColor: "text-fuchsia-500",
        hexColor: "#d946ef",
        iconColor: "text-fuchsia-200"
    },
    loop: {
        label: "Loop",
        shortDescription: "Repeat workflow a set number of times",
        longDescription: "A loop node iterates a specified number of times and executes a body for each iteration",
        icon: Repeat,
        nodeTab: "loops",
        borderColor: "border-red-500",
        bgColor: "bg-red-500",
        textColor: "text-red-500",
        hexColor: "#ef4444",
        iconColor: "text-red-200"
    },
    if: {
        label: "If",
        shortDescription: "Branch on a truthy expression",
        longDescription: "An if node conditionally executes a branch based on whether an expression is truthy",
        icon: DiamondMinus,
        nodeTab: "control",
        borderColor: "border-purple-500",
        bgColor: "bg-purple-500",
        textColor: "text-purple-500",
        hexColor: "#a855f7",
        iconColor: "text-purple-200"
    },
    script: {
        label: "Script",
        shortDescription: "Inline script code",
        longDescription: "A script node executes inline JavaScript/TypeScript code",
        icon: Braces,
        nodeTab: "other",
        borderColor: "border-rose-400",
        bgColor: "bg-rose-400",
        textColor: "text-rose-400",
        hexColor: "#fb7185",
        iconColor: "text-rose-200"
    },
    action: {
        label: "Action",
        shortDescription: "Perform an action",
        longDescription: "An action node performs an action on a basis node (e.g., add client to team)",
        icon: Box,
        nodeTab: "other",
        borderColor: "border-emerald-500",
        bgColor: "bg-emerald-500",
        textColor: "text-emerald-500",
        hexColor: "#10b981",
        iconColor: "text-emerald-200"
    },
};

export const ACTION_LABELS: Record<string, string> = {
    addClient: "Add Client",
    removeClient: "Remove Client",
    addPublic: "Add Public",
    removePublic: "Remove Public",
    getClient: "Get Client",
    send: "Send",
    create: "Create",
    destroy: "Destroy",
};

export const ACTIONS_BY_TYPE: Partial<Record<WorkspaceNodeType, string[]>> = {
    team: ["addClient", "removeClient", "addPublic", "removePublic", "getClient"],
    client: ["send"],
    object: ["create", "destroy"],
};

export interface ActionParameterInfo {
    parameters: {
        name: string;
        type: string;
        description: string;
    }[];
    context?: {
        type: string;
        description: string;
    };
    description: string;
}

export const ACTION_PARAMETERS: Record<string, ActionParameterInfo> = {
    addClient: {
        parameters: [
            { name: "client", type: "Client", description: "The client to add to the team" }
        ],
        description: "Add a client to the team"
    },
    removeClient: {
        parameters: [
            { name: "client", type: "Client", description: "The client to remove from the team" }
        ],
        description: "Remove a client from the team"
    },
    getClient: {
        parameters: [
            { name: "clientId", type: "string", description: "The ID of the client to retrieve" }
        ],
        context: {
            type: "Client",
            description: "The retrieved client object"
        },
        description: "Get a client from the team by ID"
    },
    addPublic: {
        parameters: [
            { name: "item", type: "MultyxItem", description: "The item to make public" }
        ],
        description: "Make a client item public to other team members"
    },
    removePublic: {
        parameters: [
            { name: "item", type: "MultyxItem", description: "The item to make private" }
        ],
        description: "Make a client item private"
    },
    send: {
        parameters: [
            { name: "value", type: "any", description: "The data to send to the client" }
        ],
        description: "Send data to the client"
    },
    create: {
        parameters: [],
        context: {
            type: "Object",
            description: "The newly created object instance"
        },
        description: "Create a new instance of this object"
    },
    destroy: {
        parameters: [
            { name: "objectId", type: "string", description: "The ID of the object to destroy" }
        ],
        description: "Destroy an instance of this object"
    }
};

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
    "script",
    "action"
];

// Get all basis node types for create menu (only ones that have actions or special handling)
export const BASIS_NODE_TYPES_FOR_CREATE: ("team" | "object" | "client")[] = [
    "team",
    "object",
    "client"
];
