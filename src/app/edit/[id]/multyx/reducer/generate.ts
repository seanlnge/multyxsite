import { randomUUID, variableName } from "../utils";
import {
    WorkflowNodeInfo,
    type BasisNodeType,
    type WorkflowNode,
    type WorkflowNodeType,
    type WorkspaceNode,
    type Value,
    type Variable,
} from "./types";

// Note: code file management has been removed from the reducer for now.
// We still generate code *references* (uuids) where the node schema requires them.
const makeCodeRef = (language: "ts" | "js" | "html" | "css" = "ts") => {
    const uuid = randomUUID();
    return { uuid, references: [], language, async: false };
};

export function createBasisNode(nodeType: BasisNodeType, nodeName: string, workspaceId: number, nodeId?: string): { node: WorkspaceNode<BasisNodeType> | undefined } {
    const actualNodeId = nodeId ?? randomUUID();

    switch(nodeType) {
        case "team": {
            const interfaceName = variableName(nodeName, true);
            return {
                node: {
                    id: actualNodeId,
                    nodeType: "team" as const,
                    node: {
                        id: actualNodeId,
                        name: nodeName,
                        schema: {}
                    },
                },
            };
        }
        case "object": {
            const createCode = makeCodeRef("ts");
            const updateCode = makeCodeRef("ts");
            const destroyCode = makeCodeRef("ts");
            return {
                node: {
                    id: actualNodeId,
                    nodeType: "object" as const,
                    node: {
                        name: nodeName,
                        requiredParameters: [{ name: "x", type: "number" }, { name: "y", type: "number" }],
                        fields: [
                            { name: "x", type: "number" },
                            { name: "y", type: "number" },
                        ],
                        display: { type: "shape", shape: "square", color: "#888888" },
                        lifecycle: {
                            create: createCode,
                            update: updateCode,
                            destroy: destroyCode,
                        },
                        methods: {},
                    },
                },
            };
        }
        case "function": {
            return {
                node: {
                    id: actualNodeId,
                    nodeType: "function" as const,
                    node: {
                        id: actualNodeId,
                        name: nodeName,
                        requiredParameters: [],
                    },
                },
            };
        }
        default:
            return { node: undefined };
    }
}

// Used for random string literals when creating workflow parameters.
// (You can move/replace this later when you rebuild code + proper literals.)
export const slightlyFunnyShortStringsList = [
    "hello world!",
    "welcome to multyx.io",
    "wgat it is",
    "OK",
    "this is a string",
    "did you know?"
] as const;

const randomLiteralForValueType = (type: Value["type"]): Value => {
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
    // For team/object/player/agent (or anything else), literal values are strings in the schema.
    return { nodeType: "value", isLiteral: true, type, value: "" };
};

const defaultWorkflowParams = (nodeType: WorkflowNodeType, ownerNodeId: string, variablesOut: WorkflowNode["variables"]): (Value | Variable)[] => {
    const paramTypes = WorkflowNodeInfo[nodeType as WorkflowNodeType]?.parameters ?? [];
    return paramTypes.map((t, idx) => {
        if ("isVariable" in t) {
            const variableId = randomUUID();
            // Store variable metadata on the owning workflow node.
            const nextIndex = Object.keys(variablesOut).length + 1;
            variablesOut[variableId] = {
                name: variableName(`${t.type}${nextIndex}`),
                type: typeof t.type === "number" ? "any" : t.type,
            };
            return {
                nodeType: "variable",
                ownerNodeId,
                variableId,
                isSpawn: Boolean((t as any).isSpawn),
            } satisfies Variable;
        }
        return randomLiteralForValueType(typeof t.type === "number" ? "any" : t.type);
    });
};

export function createWorkflowAstNode(
    nodeType: WorkflowNodeType,
    config?: { parameters?: (Value | Variable)[]; variables?: WorkflowNode["variables"] },
    nodeIdParam?: string,
): WorkflowNode {
    const id = nodeIdParam ?? randomUUID();
    const variables: WorkflowNode["variables"] = config?.variables ?? {};
    return {
        id,
        nodeType: "workflow",
        type: nodeType,
        variables,
        parameters: config?.parameters ?? defaultWorkflowParams(nodeType, id, variables),
        body: [],
    };
}