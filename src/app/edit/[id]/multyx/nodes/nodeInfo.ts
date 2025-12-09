import {
    Braces,
    Timer,
    SquareFunction,
    Monitor,
    Users,
    Database,
    Zap,
    Radio,
    Repeat,
    Box,
    Dice5,
    DiamondMinus,
    ArrowDown01,
    ListEnd,
    Image,
    CaseSensitive,
    Wallpaper,
    Gamepad2,
    SquareDashed,
    TextCursorInput,
    ClipboardList,
    Shapes,
    Sparkles,
    SlidersHorizontal,
    Repeat2,
    MoreHorizontal,
} from "lucide-react";
import type { WorkflowNodeType, WorkspaceNodeType, NodeTabType } from "../reducer/types";

export interface NodeInfo {
    label: string;
    shortDescription: string;
    longDescription: string;
    icon: typeof SquareFunction;
    nodeTab: NodeTabType;
    borderColor: string; // Tailwind class
    bgColor: string; // Tailwind class
    textColor: string; // Tailwind class
    hexColor: string; // Hex color for edges
    iconColor?: string; // Tailwind class for icon color (used in nodes),
    actions?: string[];
}

export const NODE_TABS: Record<NodeTabType, { label: string; color: string; textColor: string; icon: typeof SquareFunction }> = {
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
    state: {
        label: "State",
        shortDescription: "Information to access later",
        longDescription: "A state node stores persistent data that can be accessed by functions",
        icon: Database,
        nodeTab: "objects",
        borderColor: "border-orange-500",
        bgColor: "bg-orange-500",
        textColor: "text-orange-500",
        hexColor: "#f97316",
        iconColor: "text-orange-200",
    },
    function: {
        label: "Function",
        shortDescription: "Reusable code block",
        longDescription: "A function node defines executable code that can be called in workflows",
        icon: SquareFunction,
        nodeTab: "objects",
        borderColor: "border-stone-500",
        bgColor: "bg-stone-500",
        textColor: "text-stone-500",
        hexColor: "#78716c",
        iconColor: "text-stone-200",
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
    },

    /* Workflow Nodes */
    signal: {
        label: "Signal",
        shortDescription: "Custom communication to clients",
        longDescription: "A signal node enables communication between different parts of the system",
        icon: Zap,
        nodeTab: "other",
        borderColor: "border-slate-400",
        bgColor: "bg-slate-400",
        textColor: "text-slate-400",
        hexColor: "#94a3b8",
        iconColor: "text-slate-200",
        actions: ["sendTo"]
    },
    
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
    receiver: {
        label: "Receiver",
        shortDescription: "Custom communication from clients",
        longDescription: "A receiver node starts a workflow when a signal is received",
        icon: Radio,
        nodeTab: "events",
        borderColor: "border-red-500",
        bgColor: "bg-red-500",
        textColor: "text-red-500",
        hexColor: "#ef4444",
        iconColor: "text-red-200"
    },
    call: {
        label: "Call",
        shortDescription: "Execute a function",
        longDescription: "A call node executes a function and optionally stores its return value in context",
        icon: SquareFunction,
        nodeTab: "other",
        borderColor: "border-green-500",
        bgColor: "bg-green-500",
        textColor: "text-green-500",
        hexColor: "#22c55e",
        iconColor: "text-green-200"
    },
    race: {
        label: "Race",
        shortDescription: "Continue workflow based on fastest function",
        longDescription: "A race node executes multiple branches concurrently and proceeds with the first one to complete",
        icon: Timer,
        nodeTab: "other",
        borderColor: "border-orange-500",
        bgColor: "bg-orange-500",
        textColor: "text-orange-500",
        hexColor: "#f97316",
        iconColor: "text-orange-200"
    },
    switch: {
        label: "Switch",
        shortDescription: "Branch workflow based on condition",
        longDescription: "A switch node branches execution based on the value of an expression",
        icon: ArrowDown01,
        nodeTab: "control",
        borderColor: "border-indigo-500",
        bgColor: "bg-indigo-500",
        textColor: "text-indigo-500",
        hexColor: "#6366f1",
        iconColor: "text-indigo-200"
    },
    loop: {
        label: "Loop",
        shortDescription: "Repeat workflow for items in alist",
        longDescription: "A loop node iterates over an iterable expression and executes a body for each element",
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
    director: {
        label: "Director",
        shortDescription: "Set the display",
        longDescription: "A director node sets which display should be shown to the user",
        icon: Monitor,
        nodeTab: "other",
        borderColor: "border-amber-500",
        bgColor: "bg-amber-500",
        textColor: "text-amber-500",
        hexColor: "#f59e0b",
        iconColor: "text-amber-100"
    },
    random: {
        label: "Random",
        shortDescription: "Randomly select a branch",
        longDescription: "A random node randomly selects one of multiple branches to execute",
        icon: Dice5,
        nodeTab: "other",
        borderColor: "border-teal-500",
        bgColor: "bg-teal-500",
        textColor: "text-teal-500",
        hexColor: "#14b8a6",
        iconColor: "text-teal-200"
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
    raceCase: {
        label: "Race Case",
        shortDescription: "Race case branch",
        longDescription: "A race case represents one branch in a race node",
        icon: Timer,
        nodeTab: "other",
        borderColor: "border-orange-500",
        bgColor: "bg-orange-500",
        textColor: "text-orange-500",
        hexColor: "#f97316",
        iconColor: "text-orange-200"
    },
    switchCase: {
        label: "Switch Case",
        shortDescription: "Switch case branch",
        longDescription: "A switch case represents one branch in a switch node",
        icon: ArrowDown01,
        nodeTab: "other",
        borderColor: "border-indigo-500",
        bgColor: "bg-indigo-500",
        textColor: "text-indigo-500",
        hexColor: "#6366f1",
        iconColor: "text-indigo-200"
    },

    /* Display Nodes */
    display: {
        label: "Display",
        shortDescription: "Display interface",
        longDescription: "A display node represents a UI interface that can be shown to users",
        icon: Monitor,
        nodeTab: "objects",
        borderColor: "border-amber-500",
        bgColor: "bg-amber-500",
        textColor: "text-amber-500",
        hexColor: "#f59e0b",
        iconColor: "text-amber-200",
    },

    canvas: {
        label: "Canvas",
        shortDescription: "Interactive drawing surface",
        longDescription: "A canvas element provides an HTML5 canvas for custom rendering, animations, and interactive graphics. Perfect for games, data visualizations, and creative interactive experiences.",
        icon: Wallpaper,
        nodeTab: "objects",
        borderColor: "border-violet-500",
        bgColor: "bg-violet-500",
        textColor: "text-violet-500",
        iconColor: "text-violet-200",
        hexColor: "#8b5cf6",
    },
    text: {
        label: "Text",
        shortDescription: "Display text content",
        longDescription: "A text element displays static or dynamic text content with customizable styling. Use it for labels, headings, paragraphs, and any textual information in your interface.",
        icon: CaseSensitive,
        nodeTab: "objects",
        borderColor: "border-sky-500",
        bgColor: "bg-sky-500",
        textColor: "text-sky-500",
        iconColor: "text-sky-200",
        hexColor: "#0ea5e9",
    },
    button: {
        label: "Button",
        shortDescription: "Interactive button element",
        longDescription: "A button element that users can click to trigger actions and events. Buttons can execute workflows, update state, or perform any custom interaction defined in their action handlers.",
        icon: Gamepad2,
        nodeTab: "objects",
        borderColor: "border-blue-500",
        bgColor: "bg-blue-500",
        textColor: "text-blue-500",
        iconColor: "text-blue-200",
        hexColor: "#3b82f6",
    },
    image: {
        label: "Image",
        shortDescription: "Display image content",
        longDescription: "An image element displays static or dynamic images from URLs or uploaded assets. Supports various image formats and can be styled with borders, scaling, and positioning options.",
        icon: Image,
        nodeTab: "objects",
        borderColor: "border-pink-500",
        bgColor: "bg-pink-500",
        textColor: "text-pink-500",
        iconColor: "text-pink-200",
        hexColor: "#ec4899",
    },
    box: {
        label: "Box",
        shortDescription: "Container for layout",
        longDescription: "A box element serves as a container for organizing and grouping other display elements. Use boxes to create layouts, apply backgrounds, borders, and control spacing between elements.",
        icon: SquareDashed,
        nodeTab: "objects",
        borderColor: "border-lime-500",
        bgColor: "bg-lime-500",
        textColor: "text-lime-500",
        iconColor: "text-lime-200",
        hexColor: "#84cc16",
    },
    input: {
        label: "Input",
        shortDescription: "Text input field",
        longDescription: "An input element allows users to enter text, numbers, or other data. Input values can be captured via actions and used in workflows to create interactive forms and data collection interfaces.",
        icon: TextCursorInput,
        nodeTab: "objects",
        borderColor: "border-yellow-500",
        bgColor: "bg-yellow-500",
        textColor: "text-yellow-500",
        iconColor: "text-yellow-200",
        hexColor: "#eab308",
    }
};

export const ACTION_LABELS: Record<string, string> = {
    addClient: "Add Client",
    removeClient: "Remove Client",
    addPublic: "Add Public",
    removePublic: "Remove Public",
    getClient: "Get Client",
    sendTo: "Send To",
};

export const ACTIONS_BY_TYPE: Partial<Record<WorkspaceNodeType, string[]>> = {
    team: ["addClient", "removeClient", "addPublic", "removePublic", "getClient"],
    signal: ["sendTo"],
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
    sendTo: {
        parameters: [
            { name: "value", type: "any", description: "The signal data to send" },
            { name: "targets", type: "Client | Client[]", description: "The target client(s) to send the signal to (optional)" }
        ],
        description: "Send a signal to specific clients"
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
    "call",
    "race",
    "switch",
    "loop",
    "if",
    "director",
    "random",
    "script"
];

// Get all basis node types for create menu (only ones that have actions or special handling)
export const BASIS_NODE_TYPES_FOR_CREATE: ("team" | "display" | "function" | "signal")[] = [
    "team",
    "display",
    "function",
    "signal"
];
