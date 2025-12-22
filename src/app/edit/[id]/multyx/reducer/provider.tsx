"use client";

import { createContext, useContext, useEffect } from "react";
import type { ReactNode } from "react";
import type { EditorState, Group, WorkspaceNode } from "./types";
import { useEditorState, type EditorStateAPI } from "./useeditor";
import type { Workspace } from "~/server/db/schema";

// Context for the editor state
type EditorContextType = {
    state: EditorState;
    editor: EditorStateAPI;
};

const EditorContext = createContext<EditorContextType | undefined>(undefined);

// Extended Workspace type with objectImageUrls
type WorkspaceWithImages = Workspace & {
    objectImageUrls?: Record<string, string>;
};

// Provider component
export function ClientEditorProvider({ 
    children, 
    workspace, 
}: { 
    children: ReactNode;
    workspace: WorkspaceWithImages;
}) {
    const parsedNodes = Object.fromEntries(
        workspace.nodes?.map((row) => [row.nodeId, row.node]) ?? []
    ) as Record<string, WorkspaceNode>;

    // Build tabs from workflow groups
    const groups: Record<string, Group> = {};

    const workflowGroups = workspace.groups ?? [];
    if (workflowGroups.length > 0) {
        workflowGroups.forEach(group => {
            groups[group.id] = {
                id: group.id,
                label: group.label,
                type: "group",
                headIds: group.headIds,
                headPositions: group.headPositions ?? {},
            };
        });
    }
    
    const { state, editor } = useEditorState(
        parsedNodes, 
        workspace.gameId, 
        workspace.template, 
        groups
    );

    // Initialize object image refs when workspace loads
    useEffect(() => {
        if (workspace.objectImageUrls) {
            // Load images and create refs for each object
            Object.entries(workspace.objectImageUrls).forEach(([nodeId, getUrl]) => {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = () => editor.setObjectImageRef(nodeId, img);
                img.onerror = () => console.error(`Image for object ${nodeId} not yet created`);
                img.src = getUrl;
            });
        }
    }, []);

    if (!workspace.nodes) return <>{children}</>;

    return (
        <EditorContext.Provider value={{ state, editor }}>
            {children}
        </EditorContext.Provider>
    );
}

// Hook to use the editor context
export function useEditor() {
    const context = useContext(EditorContext);
    if (context === undefined) {
        throw new Error('useEditor must be used within a ClientEditorProvider');
    }
    return context;
} 