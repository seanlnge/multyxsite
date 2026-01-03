"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import type { EditorState, Group, WorkspaceNode } from "./types";
import { useEditorState, type EditorStateAPI } from "./useeditor";
import type { Workspace } from "~/server/db/schema";

// Extended Workspace type with templateImageUrls
type WorkspaceWithImages = Workspace & {
    entityImageUrls?: Record<string, string>;
};

// Context for the editor state
type EditorContextType = {
    state: EditorState;
    editor: EditorStateAPI;
};

const EditorContext = createContext<EditorContextType | undefined>(undefined);

// Provider component
export function ClientEditorProvider({ 
    children, 
    workspace, 
}: { 
    children: ReactNode;
    workspace: WorkspaceWithImages;
}) {
    const parsedNodes = useMemo(() => Object.fromEntries(
        workspace.nodes?.map((row) => [row.nodeId, row.node]) ?? []
    ), [workspace.nodes]) as Record<string, WorkspaceNode>;

    // Build tabs from workflow groups
    const groups: Record<string, Group> = useMemo(() => {
        const result: Record<string, Group> = {};
        const workflowGroups = workspace.groups ?? [];
        if (workflowGroups.length > 0) {
            workflowGroups.forEach(group => {
                result[group.id] = {
                    id: group.id,
                    label: group.label,
                    type: "group",
                    headIds: group.headIds,
                    headPositions: group.headPositions ?? {},
                };
            });
        }
        return result;
    }, [workspace.groups]);
    
    const { state, editor } = useEditorState(
        parsedNodes, 
        workspace.gameId, 
        workspace.template, 
        groups,
        workspace.entityImageUrls
    );

    // Initialize node hashes on mount
    useEffect(() => {
        editor.initializeNodeHashes();
    }, [editor]);

    // Initialize template image refs when workspace loads
    useEffect(() => {
        if (workspace.entityImageUrls) {
            // Load images and create refs for each entity
            Object.entries(workspace.entityImageUrls).forEach(([nodeId, getUrl]) => {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = () => editor.setEntityImageRef(nodeId, img);
                img.onerror = () => console.error(`Image for entity ${nodeId} not yet created`);
                img.src = getUrl;
            });
        }
    }, [workspace.entityImageUrls, editor]);

    const contextValue = useMemo(() => ({ state, editor }), [state, editor]);
    
    if (!workspace.nodes) return <>{children}</>;

    return (
        <EditorContext.Provider value={contextValue}>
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