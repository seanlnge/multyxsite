import { WorkspaceNode, WorkspaceNodeTypes } from "~/server/db/schema";
import { WorkspaceTrigger, WorkspaceInteractive, WorkspaceFunction, WorkspacePlugin } from "~/lib/templates";

// Base change type
export type BaseChange = {
    id: string;
    timestamp: number;
    type: "create" | "update" | "delete";
    entityType: "node" | "code";
    entityId: string;
    clientGeneratedId?: string; // For new entities, track the client's generated ID
};

// Node-specific changes
export type NodeChange = BaseChange & {
    entityType: "node";
    nodeType: WorkspaceNodeTypes;
    changes: {
        nodeName?: string;
        node?: WorkspaceTrigger | WorkspaceInteractive | WorkspaceFunction;
    };
};

// Code-specific changes  
export type CodeChange = BaseChange & {
    entityType: "code";
    changes: {
        code?: string;
        references?: string[];
        codeName?: string;
        fromNode?: string;
    };
};

export type Change = NodeChange | CodeChange;

// Change tracking state
export type ChangeTracker = {
    changes: Change[];
    lastSavedTimestamp: number;
    hasUnsavedChanges: boolean;
};

// Helper to create change objects
export const createChange = (
    type: "create" | "update" | "delete",
    entityType: "node" | "code",
    entityId: string,
    changes: any,
    nodeType?: WorkspaceNodeTypes,
    clientGeneratedId?: string
): Change => {
    const base: BaseChange = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        type,
        entityType,
        entityId,
        clientGeneratedId,
    };

    if (entityType === "node") {
        return {
            ...base,
            nodeType: nodeType!,
            changes,
        } as NodeChange;
    } else {
        return {
            ...base,
            changes,
        } as CodeChange;
    }
};

// Types for server communication
export type SerializedChange = {
    id: string;
    timestamp: number;
    type: "create" | "update" | "delete";
    entityType: "node" | "code";
    entityId: string;
    clientGeneratedId?: string;
    nodeType?: string;
    changes: any;
};

export type ServerResponse = {
    success: boolean;
    changes: SerializedChange[];
    codeUploadUrls?: { [clientId: string]: { url: string; serverId: string } };
    nodeIds?: { [clientId: string]: string };
    errors?: string[];
};

export const serializeChanges = (changes: Change[]): SerializedChange[] => {
    return changes.map(change => ({
        id: change.id,
        timestamp: change.timestamp,
        type: change.type,
        entityType: change.entityType,
        entityId: change.entityId,
        clientGeneratedId: change.clientGeneratedId,
        nodeType: change.entityType === "node" ? (change as NodeChange).nodeType : undefined,
        changes: change.changes,
    }));
};

export const createServerPayload = (changes: Change[], workspaceId: number) => {
    return {
        workspaceId,
        changes: serializeChanges(changes),
        timestamp: Date.now(),
    };
};

