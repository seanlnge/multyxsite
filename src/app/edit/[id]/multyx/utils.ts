import type { BasisNodeType, DisplayNodeType, WorkflowNodeType, Tab, WorkspaceNode, WorkspaceNodeType } from "./reducer/types";
import { getNodeBorderColor, getNodeBgColor, getNodeTextColor } from "./nodes/nodeInfo";

export function findTabFromNode(node: WorkspaceNode, tabs: Tab[]) {
    for(const tab of tabs) {
        if(tab.nodes.find(n => n.nodeId === node.nodeId)) return tab;
    }
    return null;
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
    const nodeTypeMap: Record<string, WorkspaceNodeType> = {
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
        "Action": "action",
        "Sequential": "sequential"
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
    const nodeTypeMap: Record<string, WorkspaceNodeType> = {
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
        "Action": "action",
        "Sequential": "sequential"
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
    const nodeTypeMap: Record<string, WorkspaceNodeType> = {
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
        "Action": "action",
        "Sequential": "sequential"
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

// Helper function to identify node types
export const isBasisNodeType = (nodeType: string): nodeType is BasisNodeType => {
    return ["team", "state", "function", "client"].includes(nodeType);
};
export const isWorkflowNodeType = (nodeType: string): nodeType is WorkflowNodeType => {
    return ["trigger", "receiver", "race", "switch", "call", "raceCase", "switchCase", "random", "loop", "if", "director", "script", "action", "signal"].includes(nodeType);
};
export const isDisplayNodeType = (nodeType: string): nodeType is DisplayNodeType => {
    return ["display", "canvas", "text", "button", "image", "box", "input"].includes(nodeType);
};
export const isWorkflowInitiatorNodeType = (nodeType: string): boolean => {
    return ["trigger", "receiver"].includes(nodeType);
};
export const isNodeType = <T extends WorkspaceNodeType>(node: WorkspaceNode, nodeType: T): node is WorkspaceNode<T> => {
    return node.nodeType === nodeType;
}

export function GetAllCodes(node: WorkspaceNode): string[] {
    const codes: string[] = [];
    if(isNodeType(node, "function")) {
        codes.push(node.node.code.uuid);
    }
    if(isNodeType(node, "state")) {
        codes.push(node.node.code.uuid);
    }
    if(isNodeType(node, "script")) {
        codes.push(node.node.code.uuid);
    }
    if(isDisplayNodeType(node.nodeType)) {
        const nodeData = (node as WorkspaceNode<DisplayNodeType>).node;
        Object.values(nodeData.actions).forEach(action => {
            codes.push(action.uuid);
        });
    }
    return codes;
}