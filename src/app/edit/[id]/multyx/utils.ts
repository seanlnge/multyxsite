import type { WorkspaceFunction, WorkspaceInteractive, WorkspaceTrigger } from "~/lib/templates";
import type { WorkspaceNode } from "~/server/db/schema";

export function getAllCodes(node: WorkspaceNode) {
    if(node.nodeType == "function") {
        return [{ codeUuid: (node.node as WorkspaceFunction).code, codeName: "function" }];
    } else if(node.nodeType == "trigger") {
        return [{ codeUuid: (node.node as WorkspaceTrigger).code, codeName: "trigger" }];
    } else if(node.nodeType == "interactive") {
        return Object.entries((node.node as WorkspaceInteractive).methods).map(([key, value]) => ({ codeUuid: value, codeName: key }));
    }

    return [];
}