import type { BasisNodeType, WorkspaceNode } from "../reducer/types";
import type { ScopeItem } from "./scope";
import { isBasisNodeType, isNodeType, variableName } from "../utils";
import { MultyxTypeToColor } from "../utils";
import { getPreviousContextBlocks, getInitiatorForNode } from "../graphview/workflow/workflowUtils";

export function TeamReferences(node: WorkspaceNode<"team">, clientUuid: string) {
    const varb = variableName(node.nodeName, true);
    const scopeItemList: ScopeItem[] = [{
        name: varb,
        typeString: "Team",
        colorString: MultyxTypeToColor("Team", ["text"]),
        uuid: node.nodeId
    }, {
        name: varb + "Clients",
        typeString: "Client[]",
        colorString: MultyxTypeToColor("Client", ["text"]),
        uuid: clientUuid
    }];

    return scopeItemList;
}

export function StateReferences(node: WorkspaceNode<"state">, clientUuid: string) {
    const scopeItems = [
        {
            name: variableName(node.nodeName, true),
            typeString: "State",
            colorString: MultyxTypeToColor("State", ["text"]),
            uuid: node.nodeId
        }
    ];

    // Add Client to scope if perClient is true
    if (node.node.perClient) {
        scopeItems.push({
            name: "Client",
            typeString: "Client",
            colorString: MultyxTypeToColor("Client", ["text"]),
            uuid: clientUuid
        });
    }

    return scopeItems;
}

export function FunctionReferences(node: WorkspaceNode<"function">, external = false) {
    return [
        {
            name: variableName(node.nodeName, true),
            typeString: "Function",
            colorString: MultyxTypeToColor("Function", ["text"]),
            uuid: node.nodeId
        },
        ...(external ? [] : node.node.parameters.map(parameter => ({
            name: parameter.name,
            typeString: parameter.typeString,
            colorString: MultyxTypeToColor("Function", ["text"]),
        })))
    ];
}

export function DisplayReferences(node: WorkspaceNode<"display">) {
    return [
        {
            name: variableName(node.nodeName, true),
            typeString: "Display",
            colorString: MultyxTypeToColor("Display", ["text"]),
            uuid: node.nodeId
        }
    ];
}

export function SignalReferences(node: WorkspaceNode<"signal">) {
    return [
        {
            name: variableName(node.nodeName, true),
            typeString: "Signal",
            colorString: MultyxTypeToColor("Signal", ["text"]),
            uuid: node.nodeId
        },
    ];
}

export function ClientReferences(node: WorkspaceNode<"client">) {
    return [
        {
            name: variableName(node.nodeName, true),
            typeString: "Client",
            colorString: MultyxTypeToColor("Client", ["text"]),
            uuid: node.nodeId
        }
    ];
}

function ReferenceSplitter(node: WorkspaceNode<BasisNodeType>, clientUuid: string, external = false) {
    if(node.nodeType === "team") return TeamReferences(node as WorkspaceNode<"team">, clientUuid);
    if(node.nodeType === "state") return StateReferences(node as WorkspaceNode<"state">, clientUuid);
    if(node.nodeType === "function") return FunctionReferences(node as WorkspaceNode<"function">, external);
    if(node.nodeType === "client") return ClientReferences(node as WorkspaceNode<"client">);
    return [];
}

export function GenerateScopeItems(codeUuid: string, nodes: Record<string, WorkspaceNode>) {
    const clientUuid = Object.values(nodes).find(node => node.nodeType === "client")?.nodeId ?? "";
    
    // First check if this is a script node
    const scriptNodeId = Object.keys(nodes).find(nodeId => {
        const node = nodes[nodeId];
        if(!node || !isNodeType(node, "script")) return false;
        return node.node.code?.uuid == codeUuid;
    });
    
    if (scriptNodeId) {
        const scriptNode = nodes[scriptNodeId] as WorkspaceNode<"script">;
        const codeObject = scriptNode.node.code;
        
        const items: ScopeItem[] = [{
            name: "multyx",
            typeString: "Multyx",
            colorString: MultyxTypeToColor("Multyx", ["text"])
        }];
        
        // Add referenced nodes provided by the code object
        codeObject.references.forEach(nodeId => {
            const referencedNode = nodes[nodeId] as WorkspaceNode<BasisNodeType>;
            if (referencedNode && isBasisNodeType(referencedNode.nodeType)) {
                items.push(...ReferenceSplitter(referencedNode, clientUuid));
            }
        });
        
        // Add context blocks from previous workflow nodes
        const initiatorId = getInitiatorForNode(scriptNodeId, nodes);
        if (initiatorId) {
            const contextBlocks = getPreviousContextBlocks(scriptNodeId, nodes, initiatorId);
            for (const context of contextBlocks) {
                items.push({
                    name: context.name,
                    typeString: context.type,
                    colorString: MultyxTypeToColor("Context", ["text"])
                });
            }
        }
        
        return items;
    }
    
    // Otherwise, check for function or state nodes
    const nodeId = Object.keys(nodes).find(nodeId => {
        const node = nodes[nodeId];
        if(!node || (!isNodeType(node, "function") && !isNodeType(node, "state"))) return false;
        return node.node.code?.uuid == codeUuid;
    }) ?? "";
    const node = nodes[nodeId] as WorkspaceNode<"function" | "state">;

    if(!node || !isBasisNodeType(node.nodeType)) return [];
    const codeObject = node.node.code;

    const items: ScopeItem[] = [{
        name: "multyx",
        typeString: "Multyx",
        colorString: MultyxTypeToColor("Multyx", ["text"])
    }];

    // Add referenced nodes provided by the node type
    items.push(...ReferenceSplitter(node as WorkspaceNode<BasisNodeType>, clientUuid));

    // Add referenced nodes provided by the code object
    codeObject.references.forEach(nodeId => {
        const referencedNode = nodes[nodeId] as WorkspaceNode<BasisNodeType>;
        if (referencedNode) {
            items.push(...ReferenceSplitter(referencedNode, clientUuid));
        }
    });

    return items;
}