import type { BasisNodeType, WorkspaceNode } from "../reducer/types";
import type { ScopeItem } from "./scope";
import { isBasisNodeType, isNodeType, variableName } from "../utils";
import { MultyxTypeToColor } from "../utils";
import { getPreviousContextBlocks, getInitiatorForNode } from "@edit/graphview/utils";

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

function ReferenceSplitter(node: WorkspaceNode, clientUuid: string, external = false) {
    if(node.nodeType === "team") return TeamReferences(node as WorkspaceNode<"team">);
    if(node.nodeType === "client") return ClientReferences(node as WorkspaceNode<"client">);
    return [];
}

export function GenerateScopeItems(codeUuid: string, nodes: Record<string, WorkspaceNode>) {
    const clientUuid = Object.values(nodes).find(node => node.nodeType === "client")?.nodeId ?? "";
    
    // Helper to get all basis nodes
    const getAllBasisNodes = () => {
        return Object.values(nodes).filter(node => {
            if(!node || !isBasisNodeType(node.nodeType)) return false;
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
        if(!node || !isNodeType(node, "script")) return false;
        return node.node.code?.uuid == codeUuid;
    }) ?? "";
    const node = nodes[nodeId] as WorkspaceNode<"script">;

    if(!node || !isBasisNodeType(node.nodeType)) return [];

    const items: ScopeItem[] = [{
        name: "multyx",
        typeString: "Multyx",
        colorString: MultyxTypeToColor("Multyx", ["text"])
    }];

    // Add referenced nodes provided by the node type (internal scope)
    items.push(...ReferenceSplitter(node, clientUuid, false));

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