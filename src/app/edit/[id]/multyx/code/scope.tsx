import { WorkspaceCode, WorkspaceNode, WorkspaceTriggerCondition } from "../reducer/types";
import { MultyxTypeToColor, variableName } from "../utils";
import { Badge } from "~/app/components/ui/badge";
import { Button } from "~/app/components/ui/button";
import { X } from "lucide-react";

export type ScopeItem = {
    name: string;
    typeString: string;
    colorString?: string;
    uuid?: string;
}

export function ScopeItem({ 
    item, 
    onRemove, 
    isRemovable 
}: { 
    item: ScopeItem; 
    onRemove?: () => void;
    isRemovable?: boolean; 
}) {
    return (
        <Badge variant="default" className="text-sm font-mono flex flex-row items-center gap-1 bg-gray-900 hover:bg-gray-500/20 cursor-pointer">
            <span className="text-white font-medium">{item.name}:</span>
            <span className={`${item.colorString ?? ""} font-bold`}>{item.typeString}</span>
            {isRemovable && onRemove && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 hover:bg-red-500/20 ml-1"
                    onClick={(e) => {
                        e.stopPropagation();
                        onRemove();
                    }}
                >
                    <X className="w-3 h-3 text-red-400 hover:text-red-300" />
                </Button>
            )}
        </Badge>
    );
}

export function generateScopeItems(nodeUuid: string, nodes: { [key: string]: WorkspaceNode }, currentCode?: WorkspaceCode) {
    const node = nodes[nodeUuid];
    if(!node) return [];
    const items: ScopeItem[] = [];

    const interactiveScopeItems = (node: WorkspaceNode<"interactive">): ScopeItem[] => {
        const scopeItemList: ScopeItem[] = [{
            name: variableName(node.nodeName, true),
            typeString: "Interactive",
            colorString: MultyxTypeToColor("Interactive", ["text"])
        }, {
            name: "clients",
            typeString: "Client[]",
            colorString: MultyxTypeToColor("Client", ["text"])
        }];

        return scopeItemList;
    };

    const clientScopeItems = (node: WorkspaceNode<"client">): ScopeItem[] => {
        return [{
            name: variableName(node.nodeName, true),
            typeString: "Client",
            colorString: MultyxTypeToColor("Client", ["text"])
        }];
    }

    const triggerScopeItems = (node: WorkspaceNode<"trigger">): ScopeItem[] => {
        const scopeItemUuidSet = new Set<string>();
        const scopeItemList: ScopeItem[] = [];

        const getRecursiveScopeItems = (condition: WorkspaceTriggerCondition) => {
            const conditionNode = nodes[condition.uuid];
            if(!conditionNode) return;

            // Add the condition node to the scope if it hasn't been added yet
            if(!scopeItemUuidSet.has(conditionNode.nodeId)) {
                scopeItemUuidSet.add(conditionNode.nodeId);
                scopeItemList.push({
                    name: variableName(conditionNode.nodeName, true),
                    typeString: condition.state,
                    colorString: condition.positive ? "text-green-500" : "text-red-500"
                });
            };

            // Recursively add the scope items of the condition nodes
            if(condition.and) getRecursiveScopeItems(condition.and);
            if(condition.or) getRecursiveScopeItems(condition.or);
        }
        getRecursiveScopeItems(node.node.condition)

        return [
            {
                name: variableName(node.nodeName, true),
                typeString: "Trigger",
                colorString: MultyxTypeToColor("Trigger", ["text"])
            },
            ...scopeItemList
        ];
    };

    const functionScopeItems = (node: WorkspaceNode<"function">): ScopeItem[] => {
        return [
            {
                name: variableName(node.nodeName, true),
                typeString: "Function",
                colorString: MultyxTypeToColor("Function", ["text"])
            },
            ...node.node.parameters.map(parameter => ({
                name: parameter.name,
                typeString: parameter.typeString,
                colorString: MultyxTypeToColor("Function", ["text"])
            }))
        ];
    }

    const spaceScopeItems = (node: WorkspaceNode<"space">): ScopeItem[] => {
        return [
            {
                name: variableName(node.nodeName, true),
                typeString: "Space",
                colorString: MultyxTypeToColor("Space", ["text"])
            }
        ];
    }
    
    if(node.nodeType === "function") items.push(...functionScopeItems(node as WorkspaceNode<"function">))
    else if(node.nodeType === "interactive") items.push(...interactiveScopeItems(node as WorkspaceNode<"interactive">))
    else if(node.nodeType === "trigger") items.push(...triggerScopeItems(node as WorkspaceNode<"trigger">))
    else if(node.nodeType === "space") items.push(...spaceScopeItems(node as WorkspaceNode<"space">))
    else if(node.nodeType === "client") items.push(...clientScopeItems(node as WorkspaceNode<"client">))

    // Add references from the node's code
    if (node.nodeType === "function" || node.nodeType === "trigger" || node.nodeType === "space") {
        let code;
        if (node.nodeType === "function") {
            code = (node as WorkspaceNode<"function">).node.code;
        } else if (node.nodeType === "trigger") {
            code = (node as WorkspaceNode<"trigger">).node.code;
        } else if (node.nodeType === "space") {
            code = (node as WorkspaceNode<"space">).node.code;
        }
        
        if (code) {
            code.references.forEach((referenceId: string) => {
                const referencedNode = nodes[referenceId];
                if (referencedNode) {
                    items.push({
                        name: variableName(referencedNode.nodeName, true),
                        typeString: referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1),
                        colorString: MultyxTypeToColor(referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1), ["text"]),
                        uuid: referencedNode.nodeId
                    });
                }
            });
        }
    } else if (node.nodeType === "interactive") {
        // For interactive nodes, check references from all events
        const interactiveNode = node as WorkspaceNode<"interactive">;
        const allEventCodes = [
            interactiveNode.node.events.initialize,
            interactiveNode.node.events.join,
            interactiveNode.node.events.leave,
            interactiveNode.node.events.update
        ];
        
        allEventCodes.forEach(eventCode => {
            eventCode.references.forEach((referenceId: string) => {
                const referencedNode = nodes[referenceId];
                if (referencedNode) {
                    items.push({
                        name: variableName(referencedNode.nodeName, true),
                        typeString: referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1),
                        colorString: MultyxTypeToColor(referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1), ["text"]),
                        uuid: referencedNode.nodeId
                    });
                }
            });
        });
    }

    items.push({
        name: "multyx",
        typeString: "Multyx",
        colorString: MultyxTypeToColor("Multyx", ["text"])
    });

    // Add referenced nodes from the code object
    if (currentCode?.references) {
        currentCode.references.forEach(nodeId => {
            const referencedNode = nodes[nodeId];
            if (referencedNode) {
                items.push({
                    name: variableName(referencedNode.nodeName, true),
                    typeString: referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1),
                    colorString: MultyxTypeToColor(referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1), ["text"]),
                    uuid: referencedNode.nodeId
                });
            }
        });
    }

    return items;
}

export function buildDeclarationString(scopeItems: ScopeItem[], nodes: { [key: string]: WorkspaceNode }) {
    return "import * as Multyx from 'multyx/src/index';\ndeclare global {\n" + scopeItems.map(scopeItem => {
        let typeString = scopeItem.typeString;

        if(typeString == "Client") return `\tconst ${scopeItem.name}: Multyx.Client;`;
        if(typeString == "Client[]") return `\tconst ${scopeItem.name}: Multyx.Client[];`;
        if(typeString == "Interactive") return `\tconst ${scopeItem.name}: Multyx.MultyxTeam;`;
        if(typeString == "Trigger") return `\tconst ${scopeItem.name}: (() => void) => void;`;
        if(typeString == "Space") return `\tconst ${scopeItem.name}: Multyx.Space;`;
        if(typeString == "Function") {
            // Find the function node using the UUID
            const functionNode = scopeItem.uuid ? nodes[scopeItem.uuid] as WorkspaceNode<"function"> | undefined : undefined;
            
            if (functionNode && functionNode.nodeType === "function") {
                // Build function signature using the node's parameters
                const paramString = functionNode.node.parameters
                    .map(param => `${param.name}: ${param.typeString}`)
                    .join(", ");
                return `\tconst ${scopeItem.name}: (${paramString}) => any;`;
            }
            // Fallback to default function signature if node not found
            return `\tconst ${scopeItem.name}: (b: number) => any;`;
        }
        if(typeString == "Multyx") return `\tconst multyx: Multyx.MultyxServer;`;
        return `\tconst ${scopeItem.name}: any;`;
    }).join("\n") + "\n}\nexport {};";
}