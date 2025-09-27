import type { WorkspaceClient, WorkspaceFunction, WorkspaceInteractive, WorkspaceSpace, WorkspaceTrigger } from "~/lib/types";
import type { WorkspaceNode } from "~/server/db/schema";

export function GetAllCodes(node: WorkspaceNode): string[] {
    if(node.nodeType == "function") {
        const functionNode = node.node as WorkspaceFunction;
        return [functionNode.code.uuid];
    } else if(node.nodeType == "trigger") {
        const triggerNode = node.node as WorkspaceTrigger;
        return [triggerNode.code.uuid];
    } else if(node.nodeType == "interactive") {
        const interactiveNode = node.node as WorkspaceInteractive;
        return [interactiveNode.events.join.uuid, interactiveNode.events.leave.uuid, interactiveNode.events.update.uuid, interactiveNode.events.initialize.uuid, ...Object.entries(interactiveNode.states).map(([, value]) => value.uuid)];
    } else if(node.nodeType == "space") {
        const spaceNode = node.node as WorkspaceSpace;
        return [spaceNode.code.uuid, spaceNode.html.uuid, spaceNode.css.uuid];
    } else if(node.nodeType == "client") {
        const clientNode = node.node as WorkspaceClient;
        return [clientNode.join.uuid, clientNode.leave.uuid, clientNode.update.uuid];
    } else if(node.nodeType == "signal") {
        // Signal nodes don't have code, they only have a typeString
        return [];
    }

    return [];
}