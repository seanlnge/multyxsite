import { Variable, type EditorState, type Value, type WorkflowNode, type ParameterType, type Parameter, type ListValueType, type ListValue } from "@edit/reducer/types";
import { WorkflowNodeInfo } from "@edit/utils";
import { type OperationVariant } from "@edit/reducer/types";
import { findWorkflowNode } from "./ast";

function isListValueType(t: ParameterType): t is ListValueType {
    return typeof t === "object" && t !== null && "nodeType" in t && t.nodeType === "list";
}

/**
 * Extract the actual type from a Parameter value
 */
function extractParameterType(param: Parameter, state: EditorState, workflowHeadId?: string): ParameterType | null {
    if (param.nodeType === "value") return param.type;
    if (param.nodeType === "list") return { nodeType: "list", itemType: param.itemType } as ParameterType;
    if (param.nodeType === "variable") {
        if (workflowHeadId) {
            // Use getVariableType to support local variables within the workflow
            return getVariableType(state, param, workflowHeadId);
        }
        
        // Fallback for global variables if no workflow head is provided
        const ownerNode = state.nodes[param.ownerNodeId];
        if (ownerNode?.nodeType === "workflow") {
            const varType = ownerNode.variables?.[param.variableId]?.type;
            if (varType) return varType;
        }
    }
    return null;
}

/**
 * Handle type dependencies like [[0]] which means "list of generic 0"
 */
function resolveGenericType(
    genDef: ParameterType | number[],
    inferredGenerics: Map<number, ParameterType>,
    allGenerics: (ParameterType | number[])[][]
): ParameterType {
    // If it's a direct type (string or ListValueType object), return it
    if (typeof genDef === "string" || (typeof genDef === "object" && genDef !== null && "nodeType" in genDef)) {
        return genDef;
    }

    // If it's an array, it represents a type dependency (e.g., [0] means "use generic 0")
    if (Array.isArray(genDef) && genDef.length > 0) {
        const depIndex = genDef[0];
        if (typeof depIndex === "number") {
            // Check if we have an inferred type for this generic
            const inferredType = inferredGenerics.get(depIndex);
            if (inferredType) {
                // Wrap it in lists based on the depth (genDef.length)
                let result: ParameterType = inferredType;
                for (let i = 0; i < genDef.length; i++) {
                    result = { nodeType: "list", itemType: result } as ParameterType;
                }
                return result;
            }

            // Otherwise, recursively resolve the dependency from the definition
            const depGenericDef = allGenerics[depIndex];
            if (depGenericDef && depGenericDef.length > 0) {
                const baseType = resolveGenericType(depGenericDef[0]!, inferredGenerics, allGenerics);
                // Wrap it in lists based on the depth
                let result: ParameterType = baseType;
                for (let i = 0; i < genDef.length; i++) {
                    result = { nodeType: "list", itemType: result } as ParameterType;
                }
                return result;
            }
        }
    }

    return "any";
}

/**
 * Get the types of a parameter for a given node and index
 * @param state - The editor state
 * @param node - The node to get the parameter types for
 * @param index - The index of the parameter to get the types for
 * @param workflowHeadId - The current workflow head ID (for local variable resolution)
 * @returns The types of the parameter (at least one type)
 */
export function getParameterTypes(state: EditorState, node: WorkflowNode, index: number, workflowHeadId?: string): ParameterType[] {
    const nodeInfo = WorkflowNodeInfo[node.type];

    // Check if parameter exists
    const param = nodeInfo.parameters[index];
    if (param === undefined) return ["any"];

    // Get the generic index for this parameter
    const genericIndex = param.generic;
    const genericDef = nodeInfo.generics[genericIndex];
    if (genericDef === undefined) return ["any"];

    // Build a map of inferred generic types from existing parameters
    const inferredGenerics = new Map<number, ParameterType>();

    // Initial pass: extract types from all parameters EXCEPT the one we are evaluating
    // This ensures we get the "widest" possible type for the target slot.
    for (const [i, p] of node.parameters.entries()) {
        if (i === index) continue;

        const otherParam = nodeInfo.parameters[i];
        if (!otherParam || !p) continue;

        const paramType = extractParameterType(p, state, workflowHeadId);
        if (paramType) {
            inferredGenerics.set(otherParam.generic, paramType);
        }
    }

    // Transitive Propagation Loop
    let changed = true;
    while (changed) {
        changed = false;
        for (let i = 0; i < nodeInfo.generics.length; i++) {
            const def = nodeInfo.generics[i];
            // Use cast to bypass "unintentional comparison" errors with literal tuple types
            if (!def || (def as unknown[]).length === 0) continue;

            // Forward Propagation: compute dependent if dependency is known
            if (!inferredGenerics.has(i)) {
                const firstOption = def[0];
                if (Array.isArray(firstOption)) {
                    const resolved = resolveGenericType(firstOption, inferredGenerics, nodeInfo.generics as (ParameterType | number[])[][]);
                    if (resolved !== "any") {
                        inferredGenerics.set(i, resolved);
                        changed = true;
                    }
                }
            }

            // Backward Propagation: compute dependency if dependent is known
            if (inferredGenerics.has(i)) {
                const currentType = inferredGenerics.get(i)!;
                const firstOption = def[0];
                if (Array.isArray(firstOption)) {
                    const depIndex = firstOption[0];
                    if (typeof depIndex === "number" && !inferredGenerics.has(depIndex)) {
                        let baseType = currentType;
                        let possible = true;
                        for (let j = 0; j < firstOption.length; j++) {
                            if (isListValueType(baseType)) {
                                baseType = baseType.itemType;
                            } else {
                                possible = false;
                                break;
                            }
                        }
                        if (possible && baseType !== "any") {
                            inferredGenerics.set(depIndex, baseType);
                            changed = true;
                        }
                    }
                }
            }
        }
    }

    // Resolve final types using the stable generic map
    const resolvedTypes: ParameterType[] = genericDef.map(genDef =>
        resolveGenericType(genDef, inferredGenerics, nodeInfo.generics as (ParameterType | number[])[][])
    );

    const finalInferred = inferredGenerics.get(genericIndex);
    if (finalInferred) return [finalInferred];

    return resolvedTypes.length > 0 ? resolvedTypes : ["any"];
}

/**
 * Create a default object for a parameter
 * @param type - The type of the parameter to create a default for
 * @returns The default object for the parameter
 */
export function createParameterDefault(type: ParameterType): Parameter {
    if (typeof type === "string") {
        const primitiveType = type as Value["type"];
        if (primitiveType === "number") return { nodeType: "value", isLiteral: true, type: "number", value: 0 };
        if (primitiveType === "boolean") return { nodeType: "value", isLiteral: true, type: "boolean", value: false };
        if (primitiveType === "string") return { nodeType: "value", isLiteral: true, type: "string", value: "" };
        return { nodeType: "value", isLiteral: true, type: primitiveType, value: "" };
    }
    // For ListValueType, create a literal list placeholder
    return { nodeType: "list", isLiteral: true, itemType: type.itemType, values: [] };
}

export type VariableMetadata = {
    info: { name: string; type: ParameterType };
    containerId: string;
    isBasis: boolean;
};

/**
 * Get the metadata for a variable, searching locally and then globally.
 * @param state - The editor state
 * @param variable - The variable to get metadata for
 * @param workflowHeadId - The current workflow head ID (for local search)
 * @returns The variable metadata or null if not found
 */
export function getVariableMetadata(
    state: EditorState,
    variable: Variable,
    workflowHeadId?: string,
): VariableMetadata | null {
    // 1. Try local workflow first
    if (workflowHeadId) {
        const head = state.nodes[workflowHeadId];
        if (head && head.nodeType === "workflow") {
            const loc = findWorkflowNode(head as WorkflowNode, variable.ownerNodeId);
            const info = loc?.node.variables?.[variable.variableId];
            if (info) return { info, containerId: workflowHeadId, isBasis: false };
        }
    }

    // 2. Try global/basis
    const ownerNode = state.nodes[variable.ownerNodeId];
    if (ownerNode) {
        if (ownerNode.nodeType === "workflow") {
            const info = ownerNode.variables?.[variable.variableId];
            if (info) return { info, containerId: variable.ownerNodeId, isBasis: false };
        }
        if (ownerNode.nodeType === "team" || ownerNode.nodeType === "template" || ownerNode.nodeType === "player") {
            return {
                info: {
                    name: (ownerNode.node as any).name ?? ownerNode.nodeType,
                    type: ownerNode.nodeType as Value["type"],
                },
                containerId: variable.ownerNodeId,
                isBasis: true,
            };
        }
    }

    return null;
}

export function getVariableType(state: EditorState, variable: Variable, workflowHeadId: string): ParameterType {
    const meta = getVariableMetadata(state, variable, workflowHeadId);
    return meta?.info.type ?? "any";
}

/**
 * Get the allowed types for a spawn variable based on its owner node's generics
 * @param state - The editor state
 * @param variable - The spawn variable
 * @returns The allowed types, or null if not a spawn variable or owner not found
 */
export function getSpawnVariableAllowedTypes(
    state: EditorState,
    variable: Variable,
    workflowHeadId: string
): ParameterType[] | null {
    if (!variable.isSpawn) return null;

    const ownerNode = findWorkflowNode(state.nodes[workflowHeadId] as WorkflowNode, variable.ownerNodeId);
    if (!ownerNode) return null;

    // Find which parameter index this spawn variable corresponds to
    for (let i = 0; i < ownerNode.node.parameters.length; i++) {
        const param = ownerNode.node.parameters[i];
        if (
            param?.nodeType === "variable" &&
            param.variableId === variable.variableId &&
            param.isSpawn
        ) {
            // Found the parameter index, get its allowed types
            return getParameterTypes(state, ownerNode.node, i, workflowHeadId);
        }
    }

    return null;
}

/**
 * Get the types of a parameter for an operation (Value or ListValue operation)
 * @param operation - The operation variant
 * @param operationParameters - The current parameters of the operation
 * @param parameterIndex - The index into operation.parameters array (the number from visibleString)
 * @param state - The editor state (for resolving variable types)
 * @param workflowHeadId - The current workflow head ID (for local variable resolution)
 * @returns The types of the parameter (at least one type)
 */
export function getOperationParameterTypes(
    operation: OperationVariant,
    operationParameters: Parameter[],
    parameterIndex: number,
    state: EditorState,
    workflowHeadId?: string
): ParameterType[] {
    // Get the generic index for this parameter position
    const genericIndex = operation.parameters[parameterIndex];
    if (genericIndex === undefined) return ["any"];

    const genericDef = operation.generics[genericIndex];
    if (!genericDef) return ["any"];

    // Build a map of inferred generic types from existing parameters
    const inferredGenerics = new Map<number, ParameterType>();

    // Initial pass: extract types from all parameters EXCEPT the target one
    // This ensures we get the "widest" possible type for the target slot.
    for (let i = 0; i < operationParameters.length; i++) {
        if (i === parameterIndex) continue;

        const p = operationParameters[i];
        if (!p) continue;

        const paramType = extractParameterType(p, state, workflowHeadId);
        if (paramType) {
            const paramGenericIndex = operation.parameters[i];
            if (paramGenericIndex !== undefined) {
                inferredGenerics.set(paramGenericIndex, paramType);
            }
        }
    }

    // Transitive Propagation Loop
    let changed = true;
    while (changed) {
        changed = false;
        for (let i = 0; i < operation.generics.length; i++) {
            const def = operation.generics[i];
            if (!def || (def as unknown[]).length === 0) continue;

            // Forward Propagation
            if (!inferredGenerics.has(i)) {
                const firstOption = def[0];
                if (Array.isArray(firstOption)) {
                    const resolved = resolveGenericType(firstOption, inferredGenerics, operation.generics as (ParameterType | number[])[][]);
                    if (resolved !== "any") {
                        inferredGenerics.set(i, resolved);
                        changed = true;
                    }
                }
            }

            // Backward Propagation
            if (inferredGenerics.has(i)) {
                const currentType = inferredGenerics.get(i)!;
                const firstOption = def[0];
                if (Array.isArray(firstOption)) {
                    const depIndex = firstOption[0];
                    if (typeof depIndex === "number" && !inferredGenerics.has(depIndex)) {
                        let baseType = currentType;
                        let possible = true;
                        for (let j = 0; j < firstOption.length; j++) {
                            if (isListValueType(baseType)) {
                                baseType = baseType.itemType;
                            } else {
                                possible = false;
                                break;
                            }
                        }
                        if (possible && baseType !== "any") {
                            inferredGenerics.set(depIndex, baseType);
                            changed = true;
                        }
                    }
                }
            }
        }
    }

    const resolvedTypes: ParameterType[] = genericDef.map(genDef =>
        resolveGenericType(genDef, inferredGenerics, operation.generics as (ParameterType | number[])[][])
    );

    const finalInferred = inferredGenerics.get(genericIndex);
    if (finalInferred) return [finalInferred];

    return resolvedTypes.length > 0 ? resolvedTypes : ["any"];
}
