import type { WorkspaceNode, DisplayNodeType, WorkspaceCode } from "../../reducer/types";
import type { FrontendScopeItem } from "./scope";
import { getHTMLElementType } from "./scope";
import { isDisplayNodeType } from "../../utils";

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
    if (!codeObject || !codeObject.references) {
        return items;
    }

    // Add referenced nodes that are display nodes
    codeObject.references.forEach(nodeId => {
        const referencedNode = nodes[nodeId];
        if (referencedNode && isDisplayNodeType(referencedNode.nodeType)) {
            const displayNode = referencedNode as WorkspaceNode<DisplayNodeType>;
            items.push({
                name: displayNode.nodeName,
                typeString: getHTMLElementType(displayNode.nodeType),
                uuid: displayNode.nodeId,
                removable: true
            });
        }
    });

    return items;
}

