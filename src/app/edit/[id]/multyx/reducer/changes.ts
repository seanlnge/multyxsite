import { WorkspaceNode } from "~/server/db/schema";
import { WorkspaceCode } from "./types";
import { hash } from "crypto";

export function HashNode(node: WorkspaceNode) {
    const str = JSON.stringify(node);
    return hash("sha256", str);
}

export function HashCode(code: WorkspaceCode) {
    const str = JSON.stringify(code);
    return hash("sha256", str);
}

export function CreateCodeChangeList(oldCodes: Record<string, WorkspaceCode>, newCodes: Record<string, WorkspaceCode>): {
    update: {
        [key: string]: {
            code: string,
            references: string[],
        }
    },
    delete: string[],
} {
    const changes: ReturnType<typeof CreateCodeChangeList> = { update: {}, delete: [] };

    for (const [uuid, code] of Object.entries(newCodes)) {
        if (oldCodes[uuid] && oldCodes[uuid].code !== code.code) {
            changes.update[uuid] = {
                code: code.code ?? "",
                references: code.references,
            };
        }
    }
    for (const [uuid, code] of Object.entries(oldCodes)) {
        if (!newCodes[uuid]) {
            changes.delete.push(uuid);
        }
    }
    return changes;
}

export function CreateNodeChangeList(oldNodes: Record<string, WorkspaceNode>, newNodes: Record<string, WorkspaceNode>) {
    const changes: {
        update: {
            [key: string]: {
                nodeName: string,
                nodeType: "function" | "interactive" | "trigger",
                node: any,
                createdAt: Date,
                updatedAt: Date,
            }
        },
        delete: string[],
    } = { update: {}, delete: [] };
    for (const [uuid, node] of Object.entries(newNodes)) {
        if (oldNodes[uuid] && oldNodes[uuid].nodeName !== node.nodeName) {
            changes.update[uuid] = {
                nodeName: node.nodeName,
                nodeType: node.nodeType,
                node: node.node,
                createdAt: node.createdAt,
                updatedAt: node.updatedAt,
            };
        }
    }
    for (const [uuid, node] of Object.entries(oldNodes)) {
        if (!newNodes[uuid]) {
            changes.delete.push(uuid);
        }
    }
    return changes;
}