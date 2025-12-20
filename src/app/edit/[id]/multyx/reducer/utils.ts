import { type EditorState, type Value, type WorkflowNode } from "./types";
import { WorkflowNodeInfo } from "@edit/utils";

/**
 * Get the types of a parameter for a given node and index
 * @param state - The editor state
 * @param node - The node to get the parameter types for
 * @param index - The index of the parameter to get the types for
 * @returns The types of the parameter
 */
export function getParameterTypes(state: EditorState, node: WorkflowNode, index: number): Value["type"][] {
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