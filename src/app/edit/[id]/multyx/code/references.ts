import type { WorkspaceNode, WorkspaceTriggerCondition } from "../reducer/types";
import type { ScopeItem } from "./scope";
import { getAllCodes, variableName } from "../utils";
import { MultyxTypeToColor } from "../utils";

export function TriggerReferences(node: WorkspaceNode<"trigger">, nodes: Record<string, WorkspaceNode>, clientUuid: string) {
    const scopeItemUuidSet = new Set<string>();
    const scopeItemList: ScopeItem[] = [];

    const getRecursiveScopeItems = (condition: WorkspaceTriggerCondition) => {
        const conditionNode = nodes[condition.uuid];
        if(!conditionNode) return;

        // Add the condition node to the scope if it hasn't been added yet
        if(!scopeItemUuidSet.has(conditionNode.nodeId)) {
            scopeItemUuidSet.add(conditionNode.nodeId);
            scopeItemList.push(...ReferenceSplitter(conditionNode, nodes, conditionNode.nodeId, clientUuid, true));
        };

        if(conditionNode.nodeType === "signal" && !scopeItemUuidSet.has(clientUuid)) {
            scopeItemUuidSet.add(clientUuid);
            scopeItemList.push({
                name: "Client",
                typeString: "Client",
                colorString: MultyxTypeToColor("Client", ["text"]),
                uuid: clientUuid
            });
        }

        // Recursively add the scope items of the condition nodes
        if(condition.and) getRecursiveScopeItems(condition.and);
        if(condition.or) getRecursiveScopeItems(condition.or);
    }
    getRecursiveScopeItems(node.node.condition)

    return [
        {
            name: variableName(node.nodeName, true),
            typeString: "Trigger",
            colorString: MultyxTypeToColor("Trigger", ["text"]),
            uuid: node.nodeId
        },
        ...scopeItemList
    ];
}

export function TeamReferences(node: WorkspaceNode<"team">, codeUuid: string, clientUuid: string) {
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

    if(node.node.events.join.uuid === codeUuid || node.node.events.leave.uuid === codeUuid) {
        scopeItemList.push({
            name: "Client",
            typeString: "Client",
            colorString: MultyxTypeToColor("Client", ["text"]),
            uuid: clientUuid
        });
    }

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

function ReferenceSplitter(node: WorkspaceNode, nodes: Record<string, WorkspaceNode>, codeUuid: string, clientUuid: string, external = false) {
    if(node.nodeType === "trigger") return TriggerReferences(node as WorkspaceNode<"trigger">, nodes, clientUuid);
    if(node.nodeType === "team") return TeamReferences(node as WorkspaceNode<"team">, codeUuid, clientUuid);
    if(node.nodeType === "state") return StateReferences(node as WorkspaceNode<"state">, clientUuid);
    if(node.nodeType === "function") return FunctionReferences(node as WorkspaceNode<"function">, external);
    if(node.nodeType === "display") return DisplayReferences(node as WorkspaceNode<"display">);
    if(node.nodeType === "signal") return SignalReferences(node as WorkspaceNode<"signal">);
    if(node.nodeType === "client") return ClientReferences(node as WorkspaceNode<"client">);
    return [];
}

export function GenerateScopeItems(codeUuid: string, nodes: Record<string, WorkspaceNode>) {
    const clientUuid = Object.values(nodes).find(node => node.nodeType === "client")?.nodeId ?? "";
    const node = Object.values(nodes).find(node => getAllCodes(node).some(code => code.uuid == codeUuid));
    if(!node) return [];
    const codeObject = getAllCodes(node).find(code => code.uuid == codeUuid);
    if(!codeObject) return [];

    const items: ScopeItem[] = [{
        name: "multyx",
        typeString: "Multyx",
        colorString: MultyxTypeToColor("Multyx", ["text"])
    }];

    // Add referenced nodes provided by the node type
    items.push(...ReferenceSplitter(node, nodes, codeUuid, clientUuid));

    // Add referenced nodes provided by the code object
    codeObject.references.forEach(nodeId => {
        const referencedNode = nodes[nodeId];
        if (referencedNode) {
            items.push(...ReferenceSplitter(referencedNode, nodes, referencedNode.nodeId, clientUuid));
        }
    });

    return items;
}