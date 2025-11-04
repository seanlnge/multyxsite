"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { EditorState, EditorStateAPI, WorkspaceCode, WorkspaceNode, Tab } from "./types";
import { useEditorState } from "./useeditor";
import { isNodeType } from "../utils";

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
    // Turn list of nodes into { [nodeId]: WorkspaceNode }
    const parsedNodes = workspace.nodes?.reduce((acc: Record<string, WorkspaceNode>, node: WorkspaceNode) => {
        acc[node.nodeId] = node;
        return acc;
    }, {} as Record<string, WorkspaceNode>) ?? {};

    // Parse codes for function and state nodes
    const parsedCodes = Object.entries(codes).reduce((acc: Record<string, WorkspaceCode>, [uuid, url]) => {
        const fromNode = Object.keys(parsedNodes).find(nodeId => {
            const node = parsedNodes[nodeId];
            if (!node || (!isNodeType(node, "function") && !isNodeType(node, "state"))) return false;
            return node.node.code.uuid === uuid;
        });

        if(!fromNode) return acc;

        const node = parsedNodes[fromNode]!;
        const codeObject = isNodeType(node, "function") ? node.node.code : isNodeType(node, "state") ? node.node.code : undefined;
        if(!codeObject) return acc;
        
        acc[uuid] = {
            code: null,
            initialCode: null,
            url: url,
            uuid: uuid,
            fromNode: fromNode,
            language: codeObject?.language ?? "ts",
            persistent: false,
            codeName: node.nodeName,
            references: codeObject?.references ?? [],
            async: codeObject?.async ?? false
        };
        return acc;
    }, {} as Record<string, WorkspaceCode>);

    // Compute workflows from triggers and receivers
    const tabs: Record<string, Tab> = {};
    Object.values(parsedNodes).forEach(node => {
        if (isNodeType(node, "trigger") || isNodeType(node, "receiver")) {
            const workflowNodes = node.node.workflowNodes || [];
            tabs[node.nodeId] = {
                id: node.nodeId,
                label: node.nodeName,
                type: "workflow",
                nodes: workflowNodes.map(id => parsedNodes[id]).filter(node => node !== undefined)
            };
        }
    });

    const { state, editor } = useEditorState(parsedNodes, parsedCodes, workspace.gameId, tabs);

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