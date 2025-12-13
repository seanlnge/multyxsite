import type { WorkspaceNode } from "../nodes";
import { EmptyTemplate } from "./empty";
import { ShooterTemplate } from "./shooter";
import { TestTemplate } from "./test";
import { TutorialTemplate } from "./tutorial";

export const Templates = {
    empty: EmptyTemplate,
    shooter: ShooterTemplate,
    test: TestTemplate,
    tutorial: TutorialTemplate
};

export const TemplateNames = Object.keys(Templates) as [keyof typeof Templates];
export type Template = keyof typeof Templates;

/**
 * Generate a template for a workspace from previously created game
 * @param workspaceId Workspace ID for new game
 * @param templateName Template name
 * @returns 
 */
export function GenerateTemplate(workspaceId: number, templateName: Template): {
    nodes: WorkspaceNode[],
    templateGameId: number,
    codes: Map<string, string>,
} {
    const template = Templates[templateName];
    const codeIdMap = new Map<string, string>();
    const idMap = new Map<string, string>();

    for(const node of template.workspaceNodes) idMap.set(node.nodeId, crypto.randomUUID());

    for(const code of template.codes) {
        const newCode = crypto.randomUUID();
        idMap.set(code, newCode);
        codeIdMap.set(code, newCode);
    }

    const nodes: WorkspaceNode[] = [];

    // Source - https://stackoverflow.com/a
    // Posted by Nitzan Tomer, modified by community. See post 'Timeline' for change history
    // Retrieved 2025-11-15, License - CC BY-SA 4.0
    type DeepWriteable<T> = { -readonly [P in keyof T]: DeepWriteable<T[P]> };
    
    // Deep copy object and replace old IDs with new ones
    function rebuildObject<T>(obj: T): DeepWriteable<T> {
        // Handle possible ID strings
        if(typeof obj === 'string') return (idMap.get(obj) ?? obj) as DeepWriteable<T>;

        // Handle non-objects
        if (typeof obj !== 'object' || obj === null) return obj;

        // Handle arrays
        if (Array.isArray(obj)) return obj.map(item => rebuildObject(item)) as DeepWriteable<T>;

        // Handle objects
        const nobj = {} as DeepWriteable<T>;
        for (const key in obj) nobj[key] = rebuildObject(obj[key]);
        return nobj;
    }

    // Deep copy all nodes (with correct UUIDs) and correct workspace ID
    for(const node of template.workspaceNodes) {
        const newNode = rebuildObject(node) as WorkspaceNode;
        newNode.workspaceId = workspaceId;
        newNode.createdAt = new Date();
        newNode.updatedAt = new Date();
        nodes.push(newNode);
    }

    return { nodes, templateGameId: template.configuration.gameId, codes: codeIdMap };
}