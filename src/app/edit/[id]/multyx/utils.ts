import type { BasisNodeType, Value, WorkflowNode, WorkspaceNode, WorkspaceNodeType } from "./reducer/types";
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

// Used for random string literals when creating workflow parameters.
export const slightlyFunnyShortStringsList = [
    "hello world!",
    "welcome to multyx.io",
    "wgat it is",
    "OK",
    "this is a string",
    "did you know?"
] as const;

export function randomLiteralForValueType(type: string): Value {
    if (type === "number") {
        return { nodeType: "value", isLiteral: true, type, value: Math.floor(Math.random() * 10 + 1) };
    }
    if (type === "boolean") {
        return { nodeType: "value", isLiteral: true, type, value: Math.random() > 0.5 ? true : false };
    }
    if (type === "string") {
        return {
            nodeType: "value",
            isLiteral: true,
            type,
            value: slightlyFunnyShortStringsList[Math.floor(Math.random() * slightlyFunnyShortStringsList.length)] ?? "",
        };
    }
    if (type === "vector") {
        return {
            nodeType: "value",
            isLiteral: false,
            type: "vector",
            operation: "vector",
            parameters: [
                { nodeType: "value", isLiteral: true, type: "number", value: 0 },
                { nodeType: "value", isLiteral: true, type: "number", value: 0 },
            ],
        };
    }
    // For team/entity/player/agent (or anything else), literal values are strings in the schema.
    return { nodeType: "value", isLiteral: true, type: type as Value["type"], value: "" };
}

// Helper function to identify node types
export const isBasisNodeType = (nodeType: string): nodeType is BasisNodeType => {
    return ["team", "entity", "ui", "player", "variable"].includes(nodeType);
};

export const isNodeType = <T extends WorkspaceNodeType>(node: WorkspaceNode, nodeType: T): node is WorkspaceNode<T> => {
    return node.nodeType === nodeType;
}

export function isWorkflowNode(node: WorkspaceNode): node is WorkflowNode {
    return node.nodeType === "workflow";
}