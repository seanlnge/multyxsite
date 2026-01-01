import type { WorkspaceNode } from "../reducer/types";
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

export function BuildDeclarationString(scopeItems: ScopeItem[]) {
    // The Monaco type/declaration pipeline has been temporarily disabled during the reducer/schema migration.
    // Keep a minimal declaration block so callers can still provide a model with globals.
    const decls = scopeItems
        .map((item) => `\tconst ${item.name}: any;`)
        .join("\n");

    return ["export {};", "declare global {", decls, "}"].join("\n");
}