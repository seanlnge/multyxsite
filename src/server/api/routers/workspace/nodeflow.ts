import type { WorkspaceFunction, WorkspaceState, WorkspaceDisplay, WorkspaceScript } from "~/lib/types";
import type { WorkspaceNode } from "~/server/db/schema";

export function GetAllCodes(node: WorkspaceNode): string[] {
    if(node.nodeType == "function") {
        const functionNode = node.node as WorkspaceFunction;
        return [functionNode.code.uuid];
    } else if(node.nodeType == "state") {
        const stateNode = node.node as WorkspaceState;
        return [stateNode.code.uuid];
    } else if(node.nodeType == "display") {
        const displayNode = node.node as WorkspaceDisplay;
        return [displayNode.code.uuid, displayNode.html.uuid, displayNode.css.uuid];
    } else if(node.nodeType == "script") {
        const scriptNode = node.node as WorkspaceScript;
        return [scriptNode.code.uuid];
    }

    return [];
}