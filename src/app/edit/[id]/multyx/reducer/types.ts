import type { ChangeTracker } from "./changes";
import type {
    WorkspaceNode,
    Value,
} from "~/server/workspace/nodes";
import type { Template } from "~/server/workspace/templates";

export * from "~/server/workspace/nodes";

/**
 * Tutorial system expects an "action" shape for verifying editor steps.
 * The editor reducer uses a method-based dispatch API (not action objects),
 * so this is intentionally a minimal, permissive type used by the tutorial layer.
 */
export type EditorAction = {
    type: string;
    payload?: unknown;
    [key: string]: unknown;
};

export type NodeTabType = "events" | "control" | "loops" | "other" | "entities";

export type Group = {
    id: string;
    label: string;
    type: "group";
    headIds: string[];
    headPositions: Record<string, { x: number; y: number }>;
};

// Configuration types for node creation
export type WorkflowNodeConfig = {
    condition?: Value;
    expression?: Value;
    iterateCount?: Value;
    action?: {
        basisType: "team" | "entity" | "player" | "ui";
        basisNode: string;
        actionType: string;
        arguments: Value[];
    };
};

export type EditorState = {
    gameId: number;
    template: Template | null;

    nodes: Record<string, WorkspaceNode>;

    currentNode: WorkspaceNode | undefined; // the active node
    activeComponentId: string | undefined;

    groups: Record<string, Group>; // groupId to Group
    activeGroup: string; // the active group ID
    pinnedGroupIds: string[]; // list of groupIds that are pinned

    modalOpen: boolean; // true if the modal overlay is open

    saving: boolean; // true if going through saving logic / requests
    opening: boolean; // true if opening a file and sending requests

    cameraX: number; // x position of camera
    cameraY: number; // y position of camera
    cameraZoom: number; // zoom level of camera

    error?: string;
    success?: string;

    testerRunning: boolean; // true if the game tester is currently running

    // Change tracking
    changeTracker: ChangeTracker;
    
    // New save tracking
    nodeHashes: Map<string, string>; // nodeId to hash
    nodeDeletions: Set<string>; // node IDs that have been deleted
    groupHashes: Map<string, string>; // groupId to hash
    groupDeletions: Set<string>; // group IDs that have been deleted
    entityImageChanges: Set<string>; // node IDs of entities with image changes

    // Presigned image URLs for entities
    entityImageUrls: Record<string, string>;

    // Image refs for canvas editing and display
    entityImageRefs: Record<string, HTMLImageElement>;
    // Images waiting to be uploaded on workspace save
    pendingEntityImages: Record<string, Blob>;
};

export type RecursivePartial<T> = {
    [P in keyof T]?: T[P] extends object ? RecursivePartial<T[P]> : T[P];
};