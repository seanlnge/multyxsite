import { randomUUID, variableName, randomLiteralForValueType } from "../utils";
import {
    WorkflowNodeInfo,
    type BasisNodeType,
    type WorkflowNode,
    type WorkflowNodeType,
    type WorkspaceNode,
    type Value,
    type Variable,
    type Parameter,
    type ParameterType,
    type ListValue,
} from "./types";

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
                const baseType = resolve(nodeInfo.generics[depIndex][0] ?? "any");
                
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

function makeEmptyVariablePlaceholder(): Variable {
    return {
        nodeType: "variable",
        ownerNodeId: "",
        variableId: "",
        isSpawn: false,
        isLiteral: false,
    };
}

function makeEmptyLiteralPlaceholder(t: ParameterType): Parameter {
    if (typeof t === "string") {
        if (t === "number") return { nodeType: "value", isLiteral: true, type: "number", value: 0 };
        if (t === "boolean") return { nodeType: "value", isLiteral: true, type: "boolean", value: false };
        if (t === "string") return { nodeType: "value", isLiteral: true, type: "string", value: "" };
        if (t === "vector") {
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
        // For team/object/player/agent/function/ui/any, literal values are strings in the schema today.
        return { nodeType: "value", isLiteral: true, type: t, value: "" };
    }
    return { nodeType: "list", isLiteral: true, itemType: t.itemType, values: [] } satisfies ListValue;
}

export function createBasisNode(nodeType: BasisNodeType, nodeName: string, workspaceId: number, nodeId?: string): { node: WorkspaceNode<BasisNodeType> | undefined } {
    const actualNodeId = nodeId ?? randomUUID();

    switch(nodeType) {
        case "team": {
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
        case "entity": {
            return {
                node: {
                    id: actualNodeId,
                    nodeType: "entity" as const,
                    node: {
                        id: actualNodeId,
                        name: nodeName,
                    },
                },
            };
        }
        case "ui": {
            return {
                node: {
                    id: actualNodeId,
                    nodeType: "ui" as const,
                    node: {
                        id: actualNodeId,
                        name: nodeName,
                        type: "text",
                        text: "Text",
                        fontFamily: "Inter",
                        fontSize: 24,
                        color: "#ffffff",
                        backgroundColor: "#1e293b",
                        width: 240,
                        height: 80,
                        borderRadius: 8,
                        padding: 8,
                        position: { x: 0, y: 0 },
                        anchoredEntityId: undefined,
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
        case "variable": {
            return {
                node: {
                    id: actualNodeId,
                    nodeType: "variable" as const,
                    node: {
                        id: actualNodeId,
                        name: nodeName,
                        type: "number",
                    },
                },
            };
        }
        default:
            return { node: undefined };
    }
}

const defaultWorkflowParams = (nodeType: WorkflowNodeType, ownerNodeId: string, variablesOut: WorkflowNode["variables"]): (Value | Variable)[] => {
    const nodeInfo = WorkflowNodeInfo[nodeType];
    const paramTypes = nodeInfo?.parameters ?? [];
    return paramTypes.map(t => {
        if ("isVariable" in t) {
            const isSpawn = "isSpawn" in t && t.isSpawn === true;

            if (isSpawn) {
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

                // If this is an entity spawn, we also spawn its field variables (position)
                if (resolvedType === "entity") {
                    const parentName = variablesOut[variableId].name;
                    variablesOut[`${variableId}.position`] = {
                        name: `${parentName}.position`,
                        type: "vector",
                    };
                }

                // If this is a player spawn, we also spawn its camera position variable
                if (resolvedType === "player") {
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
            } else {
                // If it's not a spawn, we don't automatically generate it anymore.
                // We return a placeholder variable.
                return {
                    nodeType: "variable",
                    ownerNodeId: "",
                    variableId: "",
                    isSpawn: false,
                    isLiteral: false,
                } satisfies Variable;
            }
        }
        // For non-variable parameters, get the type from the generic
        const genericIndex = t.generic;
        const genericDef = nodeInfo?.generics[genericIndex];
        const resolvedType = genericDef ? resolveGenericTypeForInit(genericDef, nodeInfo) : "any";
        // For now, only create literals for primitive types
        const literalType = typeof resolvedType === "string" ? resolvedType : "any";
        return randomLiteralForValueType(literalType);
    });
};

export function createSpawnVariableForParameter(
    node: WorkflowNode,
    parameterIndex: number,
): Variable | null {
    const nodeInfo = WorkflowNodeInfo[node.type];
    const t = nodeInfo.parameters[parameterIndex];
    if (!t || !("isVariable" in t) || !(t as typeof t & { isSpawn: boolean }).isSpawn) return null;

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

    // If this is an entity spawn, we also spawn its field variables (position)
    if (isSpawn && resolvedType === "entity") {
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

export function createEmptyWorkflowParameters(node: WorkflowNode): Parameter[] {
    const nodeInfo = WorkflowNodeInfo[node.type];
    const paramTypes = nodeInfo?.parameters ?? [];
    return paramTypes.map((t, index) => {
        if ("isVariable" in t) {
            const isSpawn = "isSpawn" in t && t.isSpawn === true;
            if (isSpawn) {
                return createSpawnVariableForParameter(node, index) ?? makeEmptyVariablePlaceholder();
            }
            return makeEmptyVariablePlaceholder();
        }
        const genericIndex = t.generic;
        const genericDef = nodeInfo?.generics[genericIndex];
        const resolvedType = genericDef ? resolveGenericTypeForInit(genericDef, nodeInfo) : "any";
        return makeEmptyLiteralPlaceholder(resolvedType);
    });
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