import type { WorkspaceNode } from "./types";
import crypto from "crypto";

// Simplified change tracking - only track node deletions
export type ChangeTracker = {
    nodeDeletions: Set<string>; // Set of node IDs that have been deleted
    hasUnsavedChanges: boolean;
};

// Helper to add deletion to the appropriate set
export const addDeletion = (
    tracker: ChangeTracker,
    entityId: string
): ChangeTracker => {
    const newNodeDeletions = new Set(tracker.nodeDeletions);
    newNodeDeletions.add(entityId);
    return {
        ...tracker,
        nodeDeletions: newNodeDeletions,
        hasUnsavedChanges: true,
    };
};

export type ServerChange = {
    type: "create" | "update" | "delete";
    entityType: "node";
    entityId: string;
    clientGeneratedId?: string;
    nodeType?: string;
    nodeData?: WorkspaceNode;
};

export type ServerResponse = {
    success: boolean;
    changes: ServerChange[];
    nodeIds?: Record<string, string>;
    errors?: string[];
};

// Hash function for nodes
export const createNodeHash = (nodeData: string): string => {
    return crypto.createHash('sha256').update(nodeData).digest('hex');
};