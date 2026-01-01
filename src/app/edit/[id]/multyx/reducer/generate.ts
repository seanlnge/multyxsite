import { randomUUID, variableName } from "../utils";
import {
    WorkflowNodeInfo,
    type BasisNodeType,
    type WorkflowNode,
    type WorkflowNodeType,
    type WorkspaceNode,
    type Value,
    type Variable,
    type ParameterType,
    type ListValueType,
} from "./types";

function isListValueType(t: ParameterType): t is ListValueType {
    return typeof t === "object" && t !== null && "nodeType" in t && t.nodeType === "list";
}

/**
 * Resolves a generic type definition to a ParameterType.
 * For initialization, we resolve the first type in the generic definition.
 */
function resolveGenericTypeForInit(
    genericDef: (ParameterType | number[])[],
    nodeInfo: typeof WorkflowNodeInfo[WorkflowNodeType]
): ParameterType {
    if (genericDef.length === 0) return "any";
    
    function resolve(genDef: ParameterType | number[]): ParameterType {
        // If it's a direct type (string or ListValueType object), return it
        if (typeof genDef === "string" || (typeof genDef === "object" && genDef !== null && "nodeType" in genDef)) {
            return genDef;
        }
        
        // If it's an array, it represents a type dependency (e.g., [0] means "use generic 0")
        if (Array.isArray(genDef) && genDef.length > 0) {
            const depIndex = genDef[0];
            if (typeof depIndex === "number" && nodeInfo.generics[depIndex]) {
                // Recursively resolve the dependency
                const baseType = resolve(nodeInfo.generics[depIndex]![0] ?? "any");
                
                // If there are more levels (e.g., [[0]] means "list of generic 0"), wrap it
                let result: ParameterType = baseType;
                for (let i = 1; i < genDef.length; i++) {
                    result = { nodeType: "list", itemType: result } as ParameterType;
                }
                return result;
            }
        }
        
        return "any";
    }
    
    return resolve(genericDef[0]!);
}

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
        case "template": {
            return {
                node: {
                    id: actualNodeId,
                    nodeType: "template" as const,
                    node: {
                        id: actualNodeId,
                        name: nodeName,
                    },
                },
            };
        }
        case "player": {
            return {
                node: {
                    id: actualNodeId,
                    nodeType: "player" as const,
                    node: {
                        id: actualNodeId,
                        name: nodeName,
                        schema: {}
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
    if (type === "vector") {
        return { nodeType: "value", isLiteral: true, type, value: { x: 0, y: 0 } };
    }
    // For team/template/player/agent (or anything else), literal values are strings in the schema.
    return { nodeType: "value", isLiteral: true, type, value: "" };
};

const defaultWorkflowParams = (nodeType: WorkflowNodeType, ownerNodeId: string, variablesOut: WorkflowNode["variables"]): (Value | Variable)[] => {
    const nodeInfo = WorkflowNodeInfo[nodeType];
    const paramTypes = nodeInfo?.parameters ?? [];
    return paramTypes.map((t, idx) => {
        if ("isVariable" in t) {
            const variableId = randomUUID();
            // Get the generic type for this parameter
            const genericIndex = t.generic;
            const genericDef = nodeInfo?.generics[genericIndex];
            const resolvedType = genericDef ? resolveGenericTypeForInit(genericDef, nodeInfo) : "any";
            
            // Generate a default name based on the type
            const typeName = typeof resolvedType === "string" ? resolvedType : "list";
            const nextIndex = Object.keys(variablesOut).length + 1;
            
            // Store variable metadata on the owning workflow node.
            variablesOut[variableId] = {
                name: variableName(`${typeName}${nextIndex}`),
                type: resolvedType,
            };

            const isSpawn = "isSpawn" in t && t.isSpawn === true;

            // If this is a template spawn, we also spawn its field variables (position)
            if (isSpawn && resolvedType === "template") {
                const parentName = variablesOut[variableId].name;
                variablesOut[`${variableId}.position`] = {
                    name: `${parentName}.position`,
                    type: "vector",
                };
            }

            // If this is a player spawn, we also spawn its camera position variable
            if (isSpawn && resolvedType === "player") {
                const parentName = variablesOut[variableId].name;
                variablesOut[`${variableId}.cameraPosition`] = {
                    name: `${parentName}.cameraPosition`,
                    type: "vector",
                };
                variablesOut[`${variableId}.mousePosition`] = {
                    name: `${parentName}.mousePosition`,
                    type: "vector",
                };
                variablesOut[`${variableId}.mouseDown`] = {
                    name: `${parentName}.mouseDown`,
                    type: "boolean",
                };
            }

            return {
                nodeType: "variable",
                ownerNodeId,
                variableId,
                isSpawn,
                isLiteral: false,
            } satisfies Variable;
        }
        // For non-variable parameters, get the type from the generic
        const genericIndex = t.generic;
        const genericDef = nodeInfo?.generics[genericIndex];
        const resolvedType = genericDef ? resolveGenericTypeForInit(genericDef, nodeInfo) : "any";
        // For now, only create literals for primitive types
        const literalType = typeof resolvedType === "string" ? resolvedType : "any";
        return randomLiteralForValueType(literalType as Value["type"]);
    });
};

export function createSpawnVariableForParameter(
    node: WorkflowNode,
    parameterIndex: number,
): Variable | null {
    const nodeInfo = WorkflowNodeInfo[node.type];
    const t = nodeInfo.parameters[parameterIndex];
    if (!t || !("isVariable" in t) || !(t as any).isSpawn) return null;

    const variableId = randomUUID();
    // Get the generic type for this parameter
    const genericIndex = t.generic;
    const genericDef = nodeInfo?.generics[genericIndex];
    const resolvedType = genericDef ? resolveGenericTypeForInit(genericDef, nodeInfo) : "any";
    
    // Generate a default name based on the type
    const typeName = typeof resolvedType === "string" ? resolvedType : "list";
    const nextIndex = Object.keys(node.variables).length + 1;
    
    // Store variable metadata on the owning workflow node.
    node.variables[variableId] = {
        name: variableName(`${typeName}${nextIndex}`),
        type: resolvedType,
    };

    const isSpawn = true;

    // If this is a template spawn, we also spawn its field variables (position)
    if (isSpawn && resolvedType === "template") {
        const parentName = node.variables[variableId].name;
        node.variables[`${variableId}.position`] = {
            name: `${parentName}.position`,
            type: "vector",
        };
    }

    // If this is a player spawn, we also spawn its camera position variable
    if (isSpawn && resolvedType === "player") {
        const parentName = node.variables[variableId].name;
        node.variables[`${variableId}.cameraPosition`] = {
            name: `${parentName}.cameraPosition`,
            type: "vector",
        };
        node.variables[`${variableId}.mousePosition`] = {
            name: `${parentName}.mousePosition`,
            type: "vector",
        };
        node.variables[`${variableId}.mouseDown`] = {
            name: `${parentName}.mouseDown`,
            type: "boolean",
        };
    }

    return {
        nodeType: "variable",
        ownerNodeId: node.id,
        variableId,
        isSpawn,
        isLiteral: false,
    };
}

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