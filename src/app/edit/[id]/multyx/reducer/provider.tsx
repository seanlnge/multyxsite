"use client";

import { createContext, useContext } from "react";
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

// Provider component
export function ClientEditorProvider({ 
    children, 
    workspace, 
}: { 
    children: ReactNode;
    workspace: Workspace;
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
    
    const { state, editor } = useEditorState(parsedNodes, workspace.gameId, workspace.template, groups);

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