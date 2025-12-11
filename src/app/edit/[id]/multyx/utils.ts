import type { BasisNodeType, WorkflowNodeType, WorkspaceNode, WorkspaceNodeType } from "./reducer/types";
import { getNodeBorderColor, getNodeBgColor, getNodeTextColor } from "./nodes/nodeInfo";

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
    
    const nodeType = type.toLowerCase();
    if (isBasisNodeType(nodeType) || isWorkflowNodeType(nodeType)) {
        return getNodeBorderColor(nodeType as WorkspaceNodeType);
    }
    
    return "border-m-black dark:border-m-white";
}

export function TypeToBgColor(type: string) {
    // Handle special cases
    if(type === "Client[]") return "bg-cyan-500/50";
    if(type === "Multyx") return "bg-purple-500/50";
    
    // Map to NodeType if possible
    const nodeType = type.toLowerCase();
    if (isBasisNodeType(nodeType) || isWorkflowNodeType(nodeType)) {
        return getNodeBgColor(nodeType as WorkspaceNodeType);
    }
    
    return "bg-m-black dark:bg-m-white";
}

export function TypeToTextColor(type: string) {
    // Handle special cases
    if(type === "Client[]") return "text-cyan-500";
    if(type === "Multyx") return "text-purple-500";
    
    const nodeType = type.toLowerCase();
    if (isBasisNodeType(nodeType) || isWorkflowNodeType(nodeType)) {
        return getNodeTextColor(nodeType as WorkspaceNodeType);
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
    return ["team", "object", "client"].includes(nodeType);
};

export const isWorkflowNodeType = (nodeType: string): nodeType is WorkflowNodeType => {
    return ["trigger", "loop", "if", "script", "action"].includes(nodeType);
};

export const isWorkflowInitiatorNodeType = (nodeType: string): boolean => {
    return nodeType === "trigger";
};

export const isNodeType = <T extends WorkspaceNodeType>(node: WorkspaceNode, nodeType: T): node is WorkspaceNode<T> => {
    return node.nodeType === nodeType;
}

export function GetAllCodes(node: WorkspaceNode): string[] {
    const codes: string[] = [];
    if(isNodeType(node, "script")) {
        codes.push(node.node.code.uuid);
    }
    if(isNodeType(node, "object")) {
        // Object lifecycle codes
        if (node.node.lifecycle.create?.uuid) codes.push(node.node.lifecycle.create.uuid);
        if (node.node.lifecycle.update?.uuid) codes.push(node.node.lifecycle.update.uuid);
        if (node.node.lifecycle.destroy?.uuid) codes.push(node.node.lifecycle.destroy.uuid);
    }
    return codes;
}
