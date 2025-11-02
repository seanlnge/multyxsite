import type { BasisNodeType, WorkflowNode, WorkflowNodeType, WorkflowTab, NodeType } from "./reducer/types";
import { getNodeBorderColor, getNodeBgColor, getNodeTextColor } from "./nodes/nodeInfo";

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
    // Handle special cases
    if(type === "Client[]") return "border-cyan-500";
    if(type === "Multyx") return "border-purple-500";
    
    // Normalize type (capitalize first letter, lowercase rest)
    const normalized = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
    
    // Map to NodeType if possible
    const nodeTypeMap: Record<string, NodeType> = {
        "Client": "client",
        "Team": "team",
        "State": "state",
        "Function": "function",
        "Trigger": "trigger",
        "Display": "display",
        "Signal": "signal",
        "Race": "race",
        "Switch": "switch",
        "Call": "call",
        "Receiver": "receiver",
        "Racecase": "raceCase",
        "Switchcase": "switchCase",
        "Random": "random",
        "Loop": "loop",
        "If": "if",
        "Director": "director",
        "Script": "script",
        "Action": "action"
    };
    
    const nodeType = nodeTypeMap[normalized];
    if (nodeType) {
        return getNodeBorderColor(nodeType);
    }
    
    return "border-m-black dark:border-m-white";
}

export function TypeToBgColor(type: string) {
    // Handle special cases
    if(type === "Client[]") return "bg-cyan-500/50";
    if(type === "Multyx") return "bg-purple-500/50";
    
    // Normalize type (capitalize first letter, lowercase rest)
    const normalized = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
    
    // Map to NodeType if possible
    const nodeTypeMap: Record<string, NodeType> = {
        "Client": "client",
        "Team": "team",
        "State": "state",
        "Function": "function",
        "Trigger": "trigger",
        "Display": "display",
        "Signal": "signal",
        "Race": "race",
        "Switch": "switch",
        "Call": "call",
        "Receiver": "receiver",
        "Racecase": "raceCase",
        "Switchcase": "switchCase",
        "Random": "random",
        "Loop": "loop",
        "If": "if",
        "Director": "director",
        "Script": "script",
        "Action": "action"
    };
    
    const nodeType = nodeTypeMap[normalized];
    if (nodeType) {
        return getNodeBgColor(nodeType);
    }
    
    return "bg-m-black dark:bg-m-white";
}

export function TypeToTextColor(type: string) {
    // Handle special cases
    if(type === "Client[]") return "text-cyan-500";
    if(type === "Multyx") return "text-purple-500";
    
    // Normalize type (capitalize first letter, lowercase rest)
    const normalized = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
    
    // Map to NodeType if possible
    const nodeTypeMap: Record<string, NodeType> = {
        "Client": "client",
        "Team": "team",
        "State": "state",
        "Function": "function",
        "Trigger": "trigger",
        "Display": "display",
        "Signal": "signal",
        "Race": "race",
        "Switch": "switch",
        "Call": "call",
        "Receiver": "receiver",
        "Racecase": "raceCase",
        "Switchcase": "switchCase",
        "Random": "random",
        "Loop": "loop",
        "If": "if",
        "Director": "director",
        "Script": "script",
        "Action": "action"
    };
    
    const nodeType = nodeTypeMap[normalized];
    if (nodeType) {
        return getNodeTextColor(nodeType);
    }
    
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

