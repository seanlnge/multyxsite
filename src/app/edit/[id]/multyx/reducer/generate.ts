import { randomUUID, variableName } from "../utils";
import {
    WorkflowNodeInfo,
    type BasisNodeType,
    type WorkflowNode,
    type WorkflowNodeType,
    type WorkspaceNode,
    type Value,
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
                        fields: [],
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

const defaultWorkflowParams = (nodeType: WorkflowNodeType): Value[] => {
    const paramTypes = WorkflowNodeInfo[nodeType as WorkflowNodeType]?.parameters ?? [];
    return paramTypes.map((t) => randomLiteralForValueType(t));
};

export function createWorkflowAstNode(nodeType: WorkflowNodeType, config?: { parameters?: Value[] }, nodeIdParam?: string): WorkflowNode {
    const id = nodeIdParam ?? randomUUID();
    return {
        id,
        nodeType: "workflow",
        type: nodeType,
        parameters: config?.parameters ?? defaultWorkflowParams(nodeType),
        body: [],
    };
}