"use client";

import { createContext, useContext, ReactNode } from "react";
import { getAllCodes } from "../utils";
import { EditorState, EditorStateAPI, WorkspaceCode, WorkspaceNode } from "./types";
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
    workspace: any;
    codes: Record<string, string>;
}) {
    if (!workspace.nodes) return <>{children}</>;

    const parsedNodes = workspace.nodes.reduce((acc: Record<string, WorkspaceNode>, node: WorkspaceNode) => {
        acc[node.nodeId] = node;
        return acc;
    }, {});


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
    }, {});

    const { state, editor } = useEditorState(parsedNodes, parsedCodes, workspace.gameId);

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