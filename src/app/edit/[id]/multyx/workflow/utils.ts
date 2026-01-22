import { type Variable, type EditorState, type Value, type WorkflowNode, type ParameterType, type Parameter, type ListValueType, type WorkspaceNode, BasisFields, isBasisNodeType } from "@edit/reducer/types";
import { WorkflowNodeInfo, randomLiteralForValueType } from "@edit/utils";
import { type OperationVariant } from "@edit/reducer/types";
import { findWorkflowNode } from "./ast";

function isListValueType(t: ParameterType): t is ListValueType {
    return typeof t === "object" && t !== null && "nodeType" in t && t.nodeType === "list";
}

function isAnyParameterType(t: ParameterType | undefined): t is "any" {
    return typeof t === "string" && t === "any";
}

/**
 * Extract the actual type from a Parameter value
 */
function extractParameterType(param: Parameter, state: EditorState, workflowHeadId?: string): ParameterType | null {
    if (param.nodeType === "value") return param.type;
    if (param.nodeType === "list") return { nodeType: "list", itemType: param.itemType } as ParameterType;
    if (param.nodeType === "variable") {
        return getVariableMetadata(state, param, workflowHeadId)?.info.type ?? null;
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
                for (const item of genDef) {
                    void item;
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
                for (const item of genDef) {
                    void item;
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
            const existing = inferredGenerics.get(otherParam.generic);
            const isSpawn = "isSpawn" in otherParam && Boolean(otherParam.isSpawn);
            const genericDefForParam = nodeInfo.generics[otherParam.generic];
            const isDependentGeneric = Boolean(Array.isArray(genericDefForParam?.[0]));
            const isSpawnDependentList = isSpawn && isListValueType(paramType) && isDependentGeneric;
            const isSpecificList =
                isListValueType(paramType) &&
                !(typeof paramType.itemType === "string" && paramType.itemType === "any");
            const isExistingListAny = Boolean(
                existing &&
                isListValueType(existing) &&
                typeof existing.itemType === "string" &&
                existing.itemType === "any"
            );

            // Lists take precedence over non-lists, unless the list is a spawn variable.
            // Spawn lists that depend on another generic should be resolved from that dependency instead.
            const shouldSet = !isSpawnDependentList && (!existing || 
                (isAnyParameterType(existing) && !isAnyParameterType(paramType)) ||
                (isListValueType(paramType) && !isListValueType(existing) && !isSpawn) ||
                (isSpecificList && isExistingListAny));

            if (shouldSet) {
                inferredGenerics.set(otherParam.generic, paramType);
            }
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
                    if (typeof depIndex === "number") {
                        let baseType = currentType;
                        let possible = true;
                        for (const item of firstOption) {
                            void item;
                            if (isListValueType(baseType)) {
                                baseType = baseType.itemType as ParameterType;
                            } else {
                                possible = false;
                                break;
                            }
                        }
                        if (possible && !isAnyParameterType(baseType)) {
                            const existing = inferredGenerics.get(depIndex);
                            const shouldSet = !existing ||
                                (isAnyParameterType(existing) && !isAnyParameterType(baseType)) ||
                                (isListValueType(currentType) && !isListValueType(existing));

                            if (shouldSet && existing !== baseType) {
                                inferredGenerics.set(depIndex, baseType);
                                changed = true;
                            }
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
        return randomLiteralForValueType(type);
    }
    // For ListValueType, create a literal list placeholder
    return { nodeType: "list", isLiteral: true, itemType: type.itemType, values: [] };
}

export type VariableMetadata = {
    info: { name: string; type: ParameterType };
    containerId: string;
    containerName?: string;
    containerType?: "player" | "team" | "entity" | "ui" | "agent" | "function" | "vector" | "variable";
    isBasis: boolean;
};

function getBaseVariableMetadata(
    state: EditorState,
    variable: Variable,
    workflowHeadId?: string,
): VariableMetadata | null {
    // 1. Try local workflow first
    if (workflowHeadId) {
        const head = state.nodes[workflowHeadId];
        if (head?.nodeType === "workflow") {
            const loc = findWorkflowNode(head, variable.ownerNodeId);
            const info = loc?.node.variables?.[variable.variableId];
            if (info) return { info, containerId: workflowHeadId, isBasis: false };
        }
    }

    // 2. Try global/basis
    const ownerNode = state.nodes[variable.ownerNodeId];
    if (ownerNode) {
        if (ownerNode.nodeType === "workflow") {
            const info = ownerNode.variables?.[variable.variableId];
            if (info) {
                if (ownerNode.type === "describe") {
                    return { 
                        info, 
                        containerId: variable.ownerNodeId, 
                        isBasis: false,
                        containerType: "function",
                        containerName: undefined
                    };
                }
                return { info, containerId: variable.ownerNodeId, isBasis: false };
            }
        }
        if (ownerNode.nodeType === "team" || ownerNode.nodeType === "entity" || ownerNode.nodeType === "ui" || ownerNode.nodeType === "player" || ownerNode.nodeType === "variable") {
            const basisNode = ownerNode.node;
            
            // Handle global variables
            if (ownerNode.nodeType === "variable") {
                const varNode = basisNode as Extract<WorkspaceNode, { nodeType: "variable" }>["node"];
                return {
                    info: {
                        name: varNode.name ?? "Variable",
                        type: varNode.type ?? "any",
                    },
                    containerId: variable.ownerNodeId,
                    containerName: varNode.name ?? "Variable",
                    containerType: "variable",
                    isBasis: true,
                };
            }

            // Check preset fields first
            let presetType: ParameterType | undefined;
            if (isBasisNodeType(ownerNode.nodeType)) {
                presetType = (BasisFields[ownerNode.nodeType] as Record<string, ParameterType>)[variable.variableId];
            }

            let fieldType: ParameterType | undefined;
            if (ownerNode.nodeType === "player" || ownerNode.nodeType === "team") {
                const schema = "schema" in basisNode ? basisNode.schema : undefined;
                fieldType = variable.variableId ? schema?.[variable.variableId]?.type : undefined;
            }
            
            const finalType = presetType ?? fieldType;

            if (finalType) {
                return {
                    info: {
                        name: variable.variableId,
                        type: finalType,
                    },
                    containerId: variable.ownerNodeId,
                    containerName: (basisNode as { name?: string }).name ?? ownerNode.nodeType,
                    containerType: ownerNode.nodeType,
                    isBasis: true,
                };
            }

            return {
                info: {
                    name: (basisNode as { name?: string }).name ?? ownerNode.nodeType,
                    type: ownerNode.nodeType as Value["type"],
                },
                containerId: variable.ownerNodeId,
                containerName: (basisNode as { name?: string }).name ?? ownerNode.nodeType,
                containerType: ownerNode.nodeType,
                isBasis: true,
            };
        }
    } else if (["player", "team", "entity", "agent", "function"].includes(variable.ownerNodeId)) {
        // Fallback for cases where ownerNodeId is just the type name (for general fields)
        const type = variable.ownerNodeId as "player" | "team" | "entity" | "agent" | "function";
        let presetType: ParameterType | undefined;
        if (isBasisNodeType(type)) {
            presetType = (BasisFields[type] as Record<string, ParameterType>)[variable.variableId];
        } else if (type === "agent") {
            if (variable.variableId === "id" || variable.variableId === "name") presetType = "string";
        } else if (type === "function") {
            // Find the describe node to get the field type
            const describeNode = Object.values(state.nodes).find(
                (n): n is WorkspaceNode<"workflow"> => n?.nodeType === "workflow" && n.type === "describe"
            );
            if (describeNode?.nodeType === "workflow" && describeNode.schema) {
                const entry = describeNode.schema.find((e) => e.name === variable.variableId);
                if (entry) presetType = entry.type;
            }
        }

        if (presetType) {
            // If it's a function field, we should point to the describe node if possible
            let containerId = variable.ownerNodeId;
            if (type === "function") {
                const describeNode = Object.values(state.nodes).find(
                    (n): n is WorkspaceNode<"workflow"> => n?.nodeType === "workflow" && n.type === "describe"
                );
                if (describeNode) containerId = describeNode.id;
            }

            return {
                info: { name: variable.variableId, type: presetType },
                containerId: containerId,
                isBasis: true,
                containerType: type,
                containerName: type === "function" ? undefined : type.charAt(0).toUpperCase() + type.slice(1),
            };
        }

        // If it's just the type name itself (not a field), return the type
        if (variable.variableId === "") {
            return {
                info: { name: type, type: type },
                containerId: variable.ownerNodeId,
                isBasis: true,
                containerType: type,
                containerName: type.charAt(0).toUpperCase() + type.slice(1),
            };
        }
    }

    return null;
}

/**
 * Get the metadata for a variable, searching locally and then globally.
 * Supports nested field access via dot notation (e.g. "player1.health").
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
    const parts = variable.variableId.split(".");
    if (parts.length <= 1) {
        return getBaseVariableMetadata(state, variable, workflowHeadId);
    }

    // Resolve the root variable first
    const rootVar: Variable = { ...variable, variableId: parts[0]! };
    let meta = getBaseVariableMetadata(state, rootVar, workflowHeadId);
    if (!meta) return null;

    // Resolve each field in the path
    for (let i = 1; i < parts.length; i++) {
        const fieldName = parts[i]!;
        const currentType = meta.info.type;

        // Fields can only be accessed on basis types (player, team, entity, agent, function) or vector
        if (typeof currentType !== "string" || !["player", "team", "entity", "agent", "function", "vector"].includes(currentType)) {
            return null;
        }

        const basisType = currentType as "player" | "team" | "entity" | "agent" | "function" | "vector";

        // Resolve field type: check presets first, then custom schema
        let fieldType: ParameterType | undefined;
        if (basisType === "vector") {
            if (fieldName === "x" || fieldName === "y") fieldType = "number";
        } else if (basisType === "agent") {
            if (fieldName === "id" || fieldName === "name") fieldType = "string";
        } else if (basisType === "function") {
            let describeNode = state.nodes[meta.containerId];
            if (!(describeNode?.nodeType === "workflow" && describeNode.type === "describe")) {
                // If the container node is not a describe node, fallback to the first describe node in the workspace.
                // This is common for variables of type 'function'.
                describeNode = Object.values(state.nodes).find(
                    (n): n is WorkspaceNode<"workflow"> => n?.nodeType === "workflow" && n.type === "describe"
                );
            }

            if (describeNode?.nodeType === "workflow" && describeNode.schema) {
                // Since fieldName is the display name (e.g. "arg1"), we need to find it in the schema
                const entry = describeNode.schema.find((e) => e.name === fieldName);
                if (entry) {
                    fieldType = entry.type;
                    // Update meta.containerId to point to the actual describe node for subsequent field lookups
                    meta.containerId = describeNode.id;
                }
            }
        } else if (isBasisNodeType(basisType)) {
            fieldType = (BasisFields[basisType] as Record<string, ParameterType>)[fieldName];
        }

        if (!fieldType) {
            // To resolve custom fields, we need the schema from a basis node of this type.
            // If the current meta is a basis node, we use it directly.
            // Otherwise, we find the first basis node of that type.
            // Only player and team nodes have custom schemas today.
            let basisNode = state.nodes[meta.containerId] as WorkspaceNode<"player" | "team"> | undefined;
            if (!basisNode || !["player", "team"].includes(basisNode.nodeType) || basisNode.nodeType !== basisType) {
                basisNode = Object.values(state.nodes).find((n): n is WorkspaceNode<"player" | "team"> => 
                    (n?.nodeType === "player" || n?.nodeType === "team") && n.nodeType === basisType
                );
            }

            if (basisNode && (basisNode.nodeType === "player" || basisNode.nodeType === "team")) {
                const basisData = basisNode.node;
                const fieldInfo = basisData.schema?.[fieldName];
                if (fieldInfo) fieldType = fieldInfo.type;
            }
        }

        if (!fieldType) return null;

        // Accumulate the path: "root.field1.field2"
        const nextContainerName: string | undefined = meta.isBasis 
            ? (meta.containerName ?? meta.info.name)
            : (meta.containerName ? `${meta.containerName}.${meta.info.name}` : meta.info.name);

        meta = {
            info: { name: fieldName, type: fieldType },
            containerId: meta.containerId,
            containerName: nextContainerName,
            containerType: basisType === "agent" ? "player" : basisType,
            isBasis: false,
        };
    }

    return meta;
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

    // Handle nested field spawn variables (e.g. "obj.x")
    // Currently, owner nodes only constrain the root variable of a spawn.
    const parts = variable.variableId.split(".");
    if (parts.length > 1) {
        // If it's a nested field of a spawn variable, the owner node doesn't 
        // directly constrain its type via parameter generics.
        return null;
    }

    const rootVariableId = parts[0]!;
    const ownerNode = findWorkflowNode(state.nodes[workflowHeadId] as WorkflowNode, variable.ownerNodeId);
    if (!ownerNode) return null;

    // Find which parameter index this spawn variable (or its root) corresponds to
    for (let i = 0; i < ownerNode.node.parameters.length; i++) {
        const param = ownerNode.node.parameters[i];
        if (
            param?.nodeType === "variable" &&
            param.variableId === rootVariableId &&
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
                const existing = inferredGenerics.get(paramGenericIndex);
                const isSpecificList =
                    isListValueType(paramType) &&
                    !(typeof paramType.itemType === "string" && paramType.itemType === "any");
                const isExistingListAny = Boolean(
                    existing &&
                    isListValueType(existing) &&
                    typeof existing.itemType === "string" &&
                    existing.itemType === "any"
                );

                // Lists take precedence over non-lists.
                const shouldSet = !existing || 
                    (isAnyParameterType(existing) && !isAnyParameterType(paramType)) ||
                    (isListValueType(paramType) && !isListValueType(existing)) ||
                    (isSpecificList && isExistingListAny);

                if (shouldSet) {
                    inferredGenerics.set(paramGenericIndex, paramType);
                }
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
                    if (typeof depIndex === "number") {
                        let baseType = currentType;
                        let possible = true;
                        for (const item of firstOption) {
                            void item;
                            if (isListValueType(baseType)) {
                                baseType = baseType.itemType as ParameterType;
                            } else {
                                possible = false;
                                break;
                            }
                        }
                        if (possible && !isAnyParameterType(baseType)) {
                            const existing = inferredGenerics.get(depIndex);
                            const shouldSet = !existing ||
                                (isAnyParameterType(existing) && !isAnyParameterType(baseType)) ||
                                (isListValueType(currentType) && !isListValueType(existing));

                            if (shouldSet && existing !== baseType) {
                                inferredGenerics.set(depIndex, baseType);
                                changed = true;
                            }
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
