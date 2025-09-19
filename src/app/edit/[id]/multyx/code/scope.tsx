import { WorkspaceNode } from "../reducer/types";
import { Badge } from "~/app/components/ui/badge";
import { Button } from "~/app/components/ui/button";
import { X } from "lucide-react";
import { MultyxTypeDeclaration } from "../../multyx";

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

export function BuildDeclarationString(scopeItems: ScopeItem[], nodes: { [key: string]: WorkspaceNode }) {
    const globalDeclarations = "import * as Multyx from 'src/index';\nexport {};\ndeclare global {\n" + scopeItems.map(scopeItem => {
        let typeString = scopeItem.typeString;

        if(typeString == "Client") return `\tconst ${scopeItem.name}: Multyx.Client;`;
        if(typeString == "Client[]") return `\tconst ${scopeItem.name}: Multyx.Client[];`;
        if(typeString == "Trigger") return `\tconst ${scopeItem.name}: (() => void) => void;`;
        if(typeString == "Space") return `\tconst ${scopeItem.name}: string;`;
        if(typeString == "Signal") return `\tconst ${scopeItem.name}: string;`;

        if(typeString == "Interactive") {
            if(!scopeItem.uuid) return `\tconst ${scopeItem.name}: Multyx.MultyxTeam;`;
            const interactiveNode = nodes[scopeItem.uuid] as WorkspaceNode<"interactive"> | undefined
            if(!interactiveNode || !interactiveNode.node.schema) return `\tconst ${scopeItem.name}: Multyx.MultyxTeam;`;
            
            // Extract interface name from schema
            const interfaceMatch = interactiveNode.node.schema.match(/interface\s+(\w+)/);
            const interfaceName = interfaceMatch ? interfaceMatch[1] : 'InteractiveSchema';
            
            // Create a custom type that extends MultyxTeam with the specific self property
            return `\t${interactiveNode.node.schema}\n\tconst ${scopeItem.name}: Multyx.MultyxTeam & { self: Multyx.MultyxItem<${interfaceName}['self']> };`;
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
        return `\tconst ${scopeItem.name}: any;`;
    }).join("\n") + "\n}";

    return globalDeclarations;
}