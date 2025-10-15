import type { WorkspaceClient, WorkspaceFunction, WorkspaceTeam, WorkspaceState, WorkspaceDisplay, WorkspaceTrigger, WorkspaceGroup } from "~/lib/types";
import type { WorkspaceNode } from "~/server/db/schema";

export function GetAllCodes(node: WorkspaceNode): string[] {
    if(node.nodeType == "function") {
        const functionNode = node.node as WorkspaceFunction;
        return [functionNode.code.uuid];
    } else if(node.nodeType == "trigger") {
        const triggerNode = node.node as WorkspaceTrigger;
        return [triggerNode.code.uuid];
    } else if(node.nodeType == "team") {
        const teamNode = node.node as WorkspaceTeam;
        return [teamNode.events.join.uuid, teamNode.events.leave.uuid, teamNode.events.update.uuid, teamNode.events.initialize.uuid];
    } else if(node.nodeType == "state") {
        const stateNode = node.node as WorkspaceState;
        return [stateNode.code.uuid];
    } else if(node.nodeType == "display") {
        const displayNode = node.node as WorkspaceDisplay;
        return [displayNode.code.uuid, displayNode.html.uuid, displayNode.css.uuid];
    } else if(node.nodeType == "client") {
        const clientNode = node.node as WorkspaceClient;
        return [clientNode.join.uuid, clientNode.leave.uuid, clientNode.update.uuid];
    } else if(node.nodeType == "signal") {
        // Signal nodes don't have code, they only have a typeString
        return [];
    } else if(node.nodeType == "group") {
        // Group nodes don't have code, they only organize references
        return [];
    }

    return [];
}