import { Badge } from "~/app/components/ui/badge";
import { XIcon } from "lucide-react";

export type FrontendScopeItem = {
    name: string;
    typeString: string;
    uuid?: string;
    removable: boolean;
};

export function FrontendScopeItem({ 
    item, 
    onRemove 
}: { 
    item: FrontendScopeItem; 
    onRemove?: () => void;
}) {
    return (
        <div className="flex items-center gap-1 px-2 py-1 rounded-sm text-xs border bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/50">
            <Badge variant="secondary" className="text-xs bg-blue-100 dark:bg-blue-900/50">
                {item.typeString}
            </Badge>
            <span className="font-medium text-blue-900 dark:text-blue-100">{item.name}</span>
            {item.removable && onRemove && (
                <button
                    onClick={onRemove}
                    className="ml-1 hover:bg-blue-200 dark:hover:bg-blue-800 rounded p-0.5"
                >
                    <XIcon className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                </button>
            )}
        </div>
    );
}

export function BuildFrontendDeclarationString(scopeItems: FrontendScopeItem[]): string {
    let declaration = "";
    
    // Add each scope item
    for (const item of scopeItems) {
        if (item.name === "multyx") {
            // multyx is already declared in MultyxClientTypeDeclaration
            continue;
        } else if (item.name === "document") {
            // document is a global DOM type
            continue;
        } else {
            // Display nodes and other variables (including element and context with custom names)
            declaration += `const ${item.name}: ${item.typeString};\n`;
        }
    }
    
    return [
        `import Multyx from 'index';`,
        `export {};`,
        `declare global {`,
        `   const multyx: Multyx;`,
        `   ${declaration}`,
        `}`
    ].join("\n");
}

// Map display node types to their corresponding HTML element types
export function getHTMLElementType(nodeType: string): string {
    switch (nodeType) {
        case "text":
            return "HTMLSpanElement";
        case "input":
            return "HTMLInputElement";
        case "button":
            return "HTMLButtonElement";
        case "image":
            return "HTMLImageElement";
        case "box":
            return "HTMLDivElement";
        case "canvas":
            return "HTMLCanvasElement";
        case "display":
            return "HTMLBodyElement";
        default:
            return "HTMLElement";
    }
}

