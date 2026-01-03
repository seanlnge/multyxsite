import { type DBWorkspaceNode } from "~/server/db/schema";
import type { WorkspaceGroup } from "../nodes";
import { EmptyTemplate } from "./empty";
import { TestTemplate } from "./test";

export const Templates = {
    empty: EmptyTemplate,
    test: TestTemplate,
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
    nodes: DBWorkspaceNode[],
    groups: WorkspaceGroup[],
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

    const nodes: DBWorkspaceNode[] = [];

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
        for (const key in obj) {
            // Remap object keys when they happen to be IDs (e.g. groups.headPositions record keys)
            const nextKey = (idMap.get(key) ?? key) as keyof DeepWriteable<T>;
            nobj[nextKey] = rebuildObject(obj[key]);
        }
        return nobj;
    }

    // Deep copy all nodes (with correct UUIDs) and correct workspace ID
    for(const node of template.workspaceNodes) {
        const newNode = rebuildObject(node) as unknown as DBWorkspaceNode;
        newNode.workspaceId = workspaceId;
        newNode.createdAt = new Date();
        newNode.updatedAt = new Date();
        nodes.push(newNode);
    }

    const groups = (template.groups ? rebuildObject(template.groups) : []) as unknown as WorkspaceGroup[];

    return { nodes, groups, templateGameId: template.configuration.gameId, codes: codeIdMap };
}