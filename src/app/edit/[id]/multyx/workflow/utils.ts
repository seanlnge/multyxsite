import { Variable, type EditorState, type Value, type WorkflowNode } from "@edit/reducer/types";
import { WorkflowNodeInfo } from "@edit/utils";
import { findWorkflowNode } from "./ast";

/**
 * Get the types of a parameter for a given node and index
 * @param state - The editor state
 * @param node - The node to get the parameter types for
 * @param index - The index of the parameter to get the types for
 * @returns The types of the parameter (at least one type)
 */
export function getParameterTypes(state: EditorState, node: WorkflowNode, index: number): [Value["type"], ...Value["type"][]] {
    const nodeInfo = WorkflowNodeInfo[node.type];

    // Check if parameter has a type
    const param = nodeInfo.parameters[index];
    if(!param) return ["any"];
    if(typeof param.type === "string") return [param.type];

    // If parameter has no type, use the generic type parameter
    if(!("generics" in nodeInfo)) return ["any"];

    // Find another generic type parameter with same type
    for(const [i, p] of node.parameters.entries()) {
        if(nodeInfo.parameters[i]?.type != param.type) continue;
        if(p.nodeType == "value") return [p.type];
        const maybeType = (state.nodes[p.ownerNodeId] as WorkflowNode)?.variables?.[p.variableId]?.type;
        if(maybeType) return [maybeType];
    }
    
    // If no other generic type parameter with same type found, use the generic type parameter
    return nodeInfo.generics[index] ?? ["any"];
}

/**
 * Create a default object for a parameter
 * @param type - The type of the parameter to create a default for
 * @returns The default object for the parameter
 */
export function createParameterDefault(type: Value["type"]): Value {
    if(type === "number") return { nodeType: "value", isLiteral: true, type: "number", value: 0 };
    if(type === "boolean") return { nodeType: "value", isLiteral: true, type: "boolean", value: false };
    if(type === "string") return { nodeType: "value", isLiteral: true, type: "string", value: "" };
    return { nodeType: "value", isLiteral: true, type, value: "" };
}

export type VariableMetadata = {
    info: { name: string; type: Value["type"] };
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
        if (ownerNode.nodeType === "team" || ownerNode.nodeType === "object" || ownerNode.nodeType === "player") {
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

export function getVariableType(state: EditorState, variable: Variable, workflowHeadId: string): Value["type"] {
    const meta = getVariableMetadata(state, variable, workflowHeadId);
    return meta?.info.type ?? "any";
}