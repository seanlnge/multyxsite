import type { BasisNodeType, WorkflowNode, WorkflowNodeType, WorkflowTab } from "./reducer/types";

export function findWorkflowFromNode(node: WorkflowNode, workflows: WorkflowTab[]) {
    for(const workflow of workflows) {
        if(workflow.workflowNodeIds.find(n => n == node.nodeId)) {
            return workflow;
        }
    }
}

export function randomUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8); // Ensures 'y' is 8, 9, A, or B
        return v.toString(16);
    });
}

// Converts any string into a camelCase variable name
export function variableName(name: string, capitalizeFirst = false) {
    const result = name
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr: string) => chr.toUpperCase()) // capitalize after non-alphanum
        .replace(/^[^a-zA-Z]+/, "") // remove leading non-letters
        .replace(/[^a-zA-Z0-9_]/g, ""); // remove all non-alphanum or underscore characters
    if(capitalizeFirst) return capitalize(result);
    return result;
}

export function capitalize(str: string) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

export function TypeToBorderColor(type: string) {
    if(type === "Client") return "border-cyan-500";
    if(type === "Client[]") return "border-cyan-500";
    if(type === "Team") return "border-emerald-500";
    if(type === "State") return "border-rose-500";
    if(type === "Function") return "border-stone-500";
    if(type === "Trigger") return "border-fuchsia-500";
    if(type === "Display") return "border-amber-500";
    if(type === "Signal") return "border-slate-400";
    if(type === "Race") return "border-orange-500";
    if(type === "Switch") return "border-indigo-500";
    if(type === "Call") return "border-green-500";
    if(type === "Receiver") return "border-red-500";
    if(type === "RaceCase") return "border-orange-500";
    if(type === "SwitchCase") return "border-indigo-500";
    if(type === "Multyx") return "border-purple-500";
    if(type === "Random") return "border-teal-500";
    if(type === "Loop") return "border-orange-500";
    if(type === "If") return "border-indigo-500";
    if(type === "Director") return "border-amber-500";
    if(type === "Script") return "border-rose-400";
    if(type === "Action") return "border-emerald-500";
    return "border-m-black dark:border-m-white";
}

export function TypeToBgColor(type: string) {
    if(type === "Client") return "bg-cyan-500/50";
    if(type === "Client[]") return "bg-cyan-500/50";
    if(type === "Team") return "bg-emerald-500/50";
    if(type === "State") return "bg-rose-500/50";
    if(type === "Function") return "bg-stone-500/50";
    if(type === "Trigger") return "bg-fuchsia-500/50";
    if(type === "Display") return "bg-amber-500/50";
    if(type === "Signal") return "bg-slate-400/50";
    if(type === "Race") return "bg-orange-500/50";
    if(type === "Switch") return "bg-indigo-500/50";
    if(type === "Call") return "bg-green-500/50";
    if(type === "Receiver") return "bg-red-500/50";
    if(type === "RaceCase") return "bg-orange-500/50";
    if(type === "SwitchCase") return "bg-indigo-500/50";
    if(type === "Multyx") return "bg-purple-500/50";
    if(type === "Random") return "bg-teal-500/50";
    if(type === "Loop") return "bg-orange-500/50";
    if(type === "If") return "bg-indigo-500/50";
    if(type === "Director") return "bg-amber-500/50";
    if(type === "Script") return "bg-rose-400/50";
    if(type === "Action") return "bg-emerald-500/50";
    return "bg-m-black dark:bg-m-white";
}

export function TypeToTextColor(type: string) {
    if(type === "Client") return "text-cyan-500";
    if(type === "Client[]") return "text-cyan-500";
    if(type === "Team") return "text-emerald-500";
    if(type === "State") return "text-rose-500";
    if(type === "Function") return "text-stone-500";
    if(type === "Trigger") return "text-fuchsia-500";
    if(type === "Display") return "text-amber-500";
    if(type === "Signal") return "text-slate-400";
    if(type === "Race") return "text-orange-500";
    if(type === "Switch") return "text-indigo-500";
    if(type === "Call") return "text-green-500";
    if(type === "Receiver") return "text-red-500";
    if(type === "RaceCase") return "text-orange-500";
    if(type === "SwitchCase") return "text-indigo-500";
    if(type === "Multyx") return "text-purple-500";
    if(type === "Random") return "text-teal-500";
    if(type === "Loop") return "text-orange-500";
    if(type === "If") return "text-indigo-500";
    if(type === "Director") return "text-amber-500";
    if(type === "Script") return "text-rose-400";
    if(type === "Action") return "text-emerald-500";
    return "text-m-black dark:text-m-white";
}

export function MultyxTypeToColor(type: string, styles: string[]) {
    const nType = type.charAt(0).toUpperCase() + type.slice(1);
    const colors: string[] = [];
    const AddColor = (color: string) => colors.push(color, "hover:" + color);
    if(styles.includes("bg")) AddColor(TypeToBgColor(nType));
    if(styles.includes("text")) AddColor(TypeToTextColor(nType));
    if(styles.includes("border")) AddColor(TypeToBorderColor(nType));
    return colors.join(" ");
}

// Helper function to identify workflow initiators
export const isBasisNode = (nodeType: string): nodeType is BasisNodeType => {
    return ["team", "state", "function", "display", "client", "signal"].includes(nodeType);
};
export const isWorkflowNode = (nodeType: string): nodeType is WorkflowNodeType => {
    return ["trigger", "receiver", "race", "switch", "call", "raceCase", "switchCase", "random", "loop", "if", "director", "script", "action"].includes(nodeType);
};
export const isWorkflowInitiator = (nodeType: string): boolean => {
    return ["trigger", "receiver"].includes(nodeType);
};

