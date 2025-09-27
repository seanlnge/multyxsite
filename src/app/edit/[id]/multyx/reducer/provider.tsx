"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { getAllCodes } from "~/app/edit/[id]/multyx/utils";
import type { EditorState, EditorStateAPI, WorkspaceCode, WorkspaceNode } from "./types";
import { useEditorState } from "./useeditor";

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
    codes 
}: { 
    children: ReactNode;
    workspace: { nodes: WorkspaceNode[]; gameId: number };
    codes: Record<string, string>;
}) {
    const parsedNodes = workspace.nodes?.reduce((acc: Record<string, WorkspaceNode>, node: WorkspaceNode) => {
        acc[node.nodeId] = node;
        return acc;
    }, {} as Record<string, WorkspaceNode>) ?? {};

    const parsedCodes = Object.entries(codes).reduce((acc: Record<string, WorkspaceCode>, [uuid, url]) => {
        const fromNode = Object.keys(parsedNodes).find(nodeId => getAllCodes(parsedNodes[nodeId]!).some(x => x.uuid == uuid)) ?? "";
        if(!fromNode) return acc;
        const codeObject = getAllCodes(parsedNodes[fromNode]!).find(x => x.uuid == uuid);
        if (!codeObject) return acc;
        
        acc[uuid] = {
            code: null,
            initialCode: null,
            url: url,
            uuid: uuid,
            fromNode: fromNode,
            language: codeObject?.language ?? "ts",
            persistent: false,
            codeName: codeObject?.codeName ?? "Untitled",
            references: codeObject?.references ?? [],
            async: codeObject?.async ?? false
        };
        return acc;
    }, {} as Record<string, WorkspaceCode>);

    const { state, editor } = useEditorState(parsedNodes, parsedCodes, workspace.gameId);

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