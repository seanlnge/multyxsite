import type { BasisNodeType, WorkspaceNode } from "../reducer/types";
import type { ScopeItem } from "./scope";
import { isBasisNodeType, isNodeType, variableName } from "../utils";
import { MultyxTypeToColor } from "../utils";
import { getPreviousContextBlocks, getInitiatorForNode } from "../graphview/workflow/workflowUtils";

export function TeamReferences(node: WorkspaceNode<"team">) {
    const varb = variableName(node.nodeName, true);
    const scopeItemList: ScopeItem[] = [{
        name: varb,
        typeString: "Team",
        colorString: MultyxTypeToColor("Team", ["text"]),
        uuid: node.nodeId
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
    if(node.nodeType === "team") return TeamReferences(node as WorkspaceNode<"team">);
    if(node.nodeType === "state") return StateReferences(node as WorkspaceNode<"state">, clientUuid);
    if(node.nodeType === "function") return FunctionReferences(node as WorkspaceNode<"function">, external);
    if(node.nodeType === "client") return ClientReferences(node as WorkspaceNode<"client">);
    return [];
}

export function GenerateScopeItems(codeUuid: string, nodes: Record<string, WorkspaceNode>) {
    const clientUuid = Object.values(nodes).find(node => node.nodeType === "client")?.nodeId ?? "";
    
    // Helper to get all basis nodes
    const getAllBasisNodes = () => {
        return Object.values(nodes).filter(node => {
            if(!node || !isBasisNodeType(node.nodeType)) return false;
            if(isNodeType(node, "state") && node.node.perClient) return false;
            if(isNodeType(node, "client")) return false;
            return true;
        }) as WorkspaceNode<BasisNodeType>[];
    };
    
    // First check if this is a script node
    const scriptNodeId = Object.keys(nodes).find(nodeId => {
        const node = nodes[nodeId];
        if(!node || !isNodeType(node, "script")) return false;
        return node.node.code?.uuid == codeUuid;
    });
    
    if (scriptNodeId) {
        const items: ScopeItem[] = [{
            name: "multyx",
            typeString: "Multyx",
            colorString: MultyxTypeToColor("Multyx", ["text"])
        }];
        
        // Automatically add all basis nodes
        const allBasisNodes = getAllBasisNodes();
        const addedNodeIds = new Set<string>();
        
        allBasisNodes.forEach(basisNode => {
            if (!addedNodeIds.has(basisNode.nodeId)) {
                const nodeItems = ReferenceSplitter(basisNode, clientUuid, true);
                nodeItems.forEach(item => {
                    items.push(item);
                    const uuid = (item as ScopeItem).uuid;
                    if (uuid !== undefined) addedNodeIds.add(uuid);
                });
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

    const items: ScopeItem[] = [{
        name: "multyx",
        typeString: "Multyx",
        colorString: MultyxTypeToColor("Multyx", ["text"])
    }];

    // Add referenced nodes provided by the node type (internal scope)
    items.push(...ReferenceSplitter(node as WorkspaceNode<BasisNodeType>, clientUuid, false));

    // Automatically add all other basis nodes (external scope)
    const allBasisNodes = getAllBasisNodes();
    const addedNodeIds = new Set<string>([nodeId]); // Don't re-add the current node
    
    allBasisNodes.forEach(basisNode => {
        if (!addedNodeIds.has(basisNode.nodeId)) {
            const nodeItems = ReferenceSplitter(basisNode, clientUuid, true);
            nodeItems.forEach(item => {
                items.push(item);
                const uuid = (item as ScopeItem).uuid;
                if (uuid !== undefined) addedNodeIds.add(uuid);
            });
        }
    });

    return items;
}