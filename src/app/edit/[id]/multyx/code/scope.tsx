import type { WorkspaceNode } from "../reducer/types";
import { Badge } from "~/app/components/ui/badge";
import { Button } from "~/app/components/ui/button";
import { X } from "lucide-react";
import { isNodeType } from "../utils";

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
            <span className={`${item.colorString ?? ""} font-bold text-nowrap`}>{item.typeString}</span>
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

export function BuildDeclarationString(scopeItems: ScopeItem[], nodes: Record<string, WorkspaceNode>) {
    const interfaceSet: Set<string> = new Set<string>();
    const interfaceNames: Record<string, string> = {};

    const clientUuid = Object.values(nodes).find(node => isNodeType(node, "client"))?.nodeId;
    
    scopeItems.forEach(scopeItem => {
        if(scopeItem.typeString == "Client" || scopeItem.typeString == "Client[]") scopeItem.uuid = clientUuid;
        if(!scopeItem.uuid) return;
        const node = nodes[scopeItem.uuid];
        if(!node || !("schema" in node.node)) return;

        // Extract the interface name from the schema using regex
        const schema = node.node.schema!;        
        const interfaceName = /interface\s+([A-Za-z0-9_]+)\s*\{/.exec(schema)?.[1] ?? "";
        if(!interfaceName) return;

        interfaceSet.add(schema);
        interfaceNames[scopeItem.uuid] = interfaceName;
    });

    const globalDeclarationStrings = [
        `import * as Multyx from 'src/index';`,
        `export {};`,
        `declare global {`,
        Array.from(interfaceSet).join("\n\t"),
        `\n\t`,
        scopeItems.map(scopeItem => {
            console.log(scopeItem);
            const typeString = scopeItem.typeString;

            if(typeString == "Trigger") return `\tconst ${scopeItem.name}: (() => void) => void;`;
            if(typeString == "Space") return `\tconst ${scopeItem.name}: string;`;
            if(typeString == "Signal") return `\tconst ${scopeItem.name}: string;`;
            
            if(typeString == "Client[]") {
                const interfaceName = interfaceNames[scopeItem.uuid ?? ""];
                if(!interfaceName) return `\tconst ${scopeItem.name}: Multyx.Client[];`;
                return `\tconst ${scopeItem.name}: (Multyx.Client & { self: Multyx.MultyxItem<globalThis.${interfaceName}['self']> })[];`;
            }

            if(typeString == "Client") {
                const interfaceName = interfaceNames[scopeItem.uuid ?? ""];
                if(!interfaceName) return `\tconst ${scopeItem.name}: Multyx.Client;`;
                return `\tconst ${scopeItem.name}: Multyx.Client & { self: Multyx.MultyxItem<globalThis.${interfaceName}['self']> };`;
            }

            if(typeString == "Team") {
                const interfaceName = interfaceNames[scopeItem.uuid ?? ""];
                if(!interfaceName) return `\tconst ${scopeItem.name}: Multyx.MultyxTeam;`;
                return `\tconst ${scopeItem.name}: Multyx.MultyxTeam & { self: Multyx.MultyxItem<globalThis.${interfaceName}['self']> };`;
            }

            if(typeString == "State") {
                return `\tconst ${scopeItem.name}: Multyx.MultyxState;`;
            }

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
            return `\tconst ${scopeItem.name}: ${scopeItem.typeString};`;
        }).join("\n"),
        `}`
    ];

    return globalDeclarationStrings.join("\n");
}