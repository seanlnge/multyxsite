import type { BasisNodeType, WorkflowNode, WorkspaceNode, WorkspaceNodeType } from "./reducer/types";
export { WorkflowNodeInfo } from "~/server/workspace/nodes/workflow";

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

// Helper function to identify node types
export const isBasisNodeType = (nodeType: string): nodeType is BasisNodeType => {
    return ["team", "object", "player", "function"].includes(nodeType);
};

export const isNodeType = <T extends WorkspaceNodeType>(node: WorkspaceNode, nodeType: T): node is WorkspaceNode<T> => {
    return node.nodeType === nodeType;
}

export function GetAllCodes(node: WorkspaceNode): string[] {
    const codes: string[] = [];
    if(isNodeType(node, "object")) {
        // Object lifecycle codes
        if (node.node.lifecycle.create?.uuid) codes.push(node.node.lifecycle.create.uuid);
        if (node.node.lifecycle.update?.uuid) codes.push(node.node.lifecycle.update.uuid);
        if (node.node.lifecycle.destroy?.uuid) codes.push(node.node.lifecycle.destroy.uuid);
    }
    return codes;
}

export function isWorkflowNode(node: WorkspaceNode): node is WorkflowNode {
    return node.nodeType === "workflow";
}