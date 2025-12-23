"use client";

import { createContext, useContext, useEffect } from "react";
import type { ReactNode } from "react";
import type { EditorState, Group, WorkspaceNode } from "./types";
import { useEditorState, type EditorStateAPI } from "./useeditor";
import type { Workspace } from "~/server/db/schema";

// Extended Workspace type with templateImageUrls
type WorkspaceWithImages = Workspace & {
    templateImageUrls?: Record<string, string>;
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

    // Initialize node hashes on mount
    useEffect(() => {
        editor.initializeNodeHashes();
    }, []);

    // Initialize template image refs when workspace loads
    useEffect(() => {
        if (workspace.templateImageUrls) {
            // Load images and create refs for each template
            Object.entries(workspace.templateImageUrls).forEach(([nodeId, getUrl]) => {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = () => editor.setTemplateImageRef(nodeId, img);
                img.onerror = () => console.error(`Image for template ${nodeId} not yet created`);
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