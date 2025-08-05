import { WorkspaceNode, WorkspaceNodeTypes } from "~/server/db/schema";
import type { WorkspaceTrigger, WorkspaceInteractive, WorkspaceFunction } from "~/lib/templates";
import type { WorkspacePlugin } from "~/lib/types";
import crypto from "crypto";

// Simplified change tracking - only track deletions
export type ChangeTracker = {
    nodeDeletions: Set<string>; // Set of node IDs that have been deleted
    codeDeletions: Set<string>; // Set of code UUIDs that have been deleted
    hasUnsavedChanges: boolean;
};

// Helper to add deletion to the appropriate set
export const addDeletion = (
    tracker: ChangeTracker,
    entityType: "node" | "code",
    entityId: string
): ChangeTracker => {
    if (entityType === "node") {
        const newNodeDeletions = new Set(tracker.nodeDeletions);
        newNodeDeletions.add(entityId);
        return {
            ...tracker,
            nodeDeletions: newNodeDeletions,
            hasUnsavedChanges: true,
        };
    } else {
        const newCodeDeletions = new Set(tracker.codeDeletions);
        newCodeDeletions.add(entityId);
        return {
            ...tracker,
            codeDeletions: newCodeDeletions,
            hasUnsavedChanges: true,
        };
    }
};

// Legacy types for backward compatibility (not used in new system)
export type ServerChange = {
    type: "create" | "update" | "delete";
    entityType: "node" | "code";
    entityId: string;
    clientGeneratedId?: string;
    nodeType?: string;
    nodeData?: WorkspaceTrigger | WorkspaceInteractive | WorkspaceFunction;
};

export type ServerResponse = {
    success: boolean;
    changes: ServerChange[];
    codeUploadUrls?: { [clientId: string]: { url: string; serverId: string } };
    nodeIds?: { [clientId: string]: string };
    errors?: string[];
};

// Legacy function for backward compatibility (not used in new system)
export const createServerPayload = (tracker: ChangeTracker, workspaceId: number) => {
    return {
        workspaceId,
        changes: [],
        timestamp: Date.now(),
    };
};

// Legacy compatibility functions (for backward compatibility)
export const createChange = (
    type: "create" | "update" | "delete",
    entityType: "node" | "code",
    entityId: string,
    changes: any,
    nodeType?: WorkspaceNodeTypes,
    clientGeneratedId?: string
): any => {
    // This is now a no-op for the new system, but kept for compatibility
    return null;
};

export type Change = any; // Legacy type, not used in new system
export type SerializedChange = any; // Legacy type, not used in new system

export const serializeChanges = (changes: any[]): any[] => {
    // Legacy function, not used in new system
    return [];
};

// Hash function for nodes
export const createNodeHash = (nodeData: string): string => {
    return crypto.createHash('sha256').update(nodeData).digest('hex');
};

// Helper to get all codes from a node
export const getAllCodesFromNode = (node: WorkspaceNode): string[] => {
    const codes: string[] = [];
    
    // Add main code
    if (node.node.code?.uuid) {
        codes.push(node.node.code.uuid);
    }
    
    // Add event codes for interactive nodes
    if (node.nodeType === "interactive" && "events" in node.node) {
        Object.values(node.node.events).forEach(eventCodeUuid => {
            if (typeof eventCodeUuid === "string") {
                codes.push(eventCodeUuid);
            }
        });
    }
    
    return codes;
};

