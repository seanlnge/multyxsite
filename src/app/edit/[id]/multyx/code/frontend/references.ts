import type { WorkspaceNode, DisplayNodeType, WorkspaceCode } from "../../reducer/types";
import type { FrontendScopeItem } from "./scope";
import { getHTMLElementType } from "./scope";
import { isDisplayNodeType, variableName } from "../../utils";

/**
 * Generate frontend scope items from code references
 * Finds all display nodes in the references and creates scope items from them
 */
export function GenerateFrontendScopeItems(
    codeUuid: string,
    nodes: Record<string, WorkspaceNode>,
    codes: Record<string, WorkspaceCode>
): FrontendScopeItem[] {
    const items: FrontendScopeItem[] = [
        { name: "document", typeString: "Document", removable: false },
        { name: "multyx", typeString: "Multyx", removable: false }
    ];

    // Get the code object
    const codeObject = codes[codeUuid];
    if (!codeObject) {
        return items;
    }

    // Check if this code belongs to a display node (initialize, update, or action)
    const ownerNode = nodes[codeObject.fromNode];
    if (ownerNode && isDisplayNodeType(ownerNode.nodeType)) {
        const displayNode = ownerNode as WorkspaceNode<DisplayNodeType>;
        const elementVarName = variableName(displayNode.nodeName, true);
        
        // Add the display node's HTML element as a scope item
        items.push({
            name: elementVarName,
            typeString: getHTMLElementType(displayNode.nodeType),
            uuid: displayNode.nodeId,
            removable: false
        });
        
        // If it's a canvas, also add the canvas context
        if (displayNode.nodeType === "canvas") {
            items.push({
                name: elementVarName + "Ctx",
                typeString: "CanvasRenderingContext2D",
                removable: false
            });
        }
    }

    // Add referenced nodes that are display nodes
    if (codeObject.references) {
        codeObject.references.forEach(nodeId => {
            const referencedNode = nodes[nodeId];
            if (referencedNode && isDisplayNodeType(referencedNode.nodeType)) {
                const displayNode = referencedNode as WorkspaceNode<DisplayNodeType>;
                items.push({
                    name: variableName(displayNode.nodeName, true),
                    typeString: getHTMLElementType(displayNode.nodeType),
                    uuid: displayNode.nodeId,
                    removable: true
                });
            }
        });
    }

    return items;
}

