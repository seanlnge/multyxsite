import type { BasisNodeType, WorkspaceNode } from "../reducer/types";
import type { ScopeItem } from "./scope";
import { isBasisNodeType, isNodeType, variableName } from "../utils";
import { MultyxTypeToColor } from "../utils";

// NOTE: The legacy "script node" / code-scope wiring was removed in the new workspace schema.
// This module now provides a minimal scope list for the remaining basis nodes.

export function TeamReferences(node: WorkspaceNode<"team">) {
    const varb = variableName(node.node.name, true);
    const scopeItemList: ScopeItem[] = [{
        name: varb,
        typeString: "Team",
        colorString: MultyxTypeToColor("Team", ["text"]),
        uuid: node.id
    }];

    return scopeItemList;
}

export function PlayerReferences(node: WorkspaceNode<"player">) {
    return [
        {
            name: variableName(node.node.name, true),
            typeString: "Player",
            colorString: MultyxTypeToColor("Player", ["text"]),
            uuid: node.id
        }
    ];
}

function ReferenceSplitter(node: WorkspaceNode, playerUuid: string, external = false) {
    if(node.nodeType === "team") return TeamReferences(node as WorkspaceNode<"team">);
    if(node.nodeType === "player") return PlayerReferences(node as WorkspaceNode<"player">);
    return [];
}

export function GenerateScopeItems(codeUuid: string, nodes: Record<string, WorkspaceNode>) {
    void codeUuid;

    const playerUuid = Object.values(nodes).find(node => node.nodeType === "player")?.id ?? "";

    // Helper to get all basis nodes
    const getAllBasisNodes = () => {
        return Object.values(nodes).filter(node => {
            if(!node || !isBasisNodeType(node.nodeType)) return false;
            if(isNodeType(node, "player")) return false;
            return true;
        }) as WorkspaceNode<BasisNodeType>[];
    };

    const items: ScopeItem[] = [{
        name: "multyx",
        typeString: "Multyx",
        colorString: MultyxTypeToColor("Multyx", ["text"])
    }];

    // Automatically add all basis nodes
    const allBasisNodes = getAllBasisNodes();
    const addedNodeIds = new Set<string>();
    
    allBasisNodes.forEach(basisNode => {
        if (!addedNodeIds.has(basisNode.id)) {
            const nodeItems = ReferenceSplitter(basisNode, playerUuid, true);
            nodeItems.forEach(item => {
                items.push(item);
                const uuid = (item as ScopeItem).uuid;
                if (uuid !== undefined) addedNodeIds.add(uuid);
            });
        }
    });

    return items;
}