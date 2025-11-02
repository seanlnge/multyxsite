"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { EditorState, EditorStateAPI, WorkspaceCode, WorkspaceNode, WorkflowTab } from "./types";
import { useEditorState } from "./useeditor";
import { WorkspaceFunction, WorkspaceState } from "~/lib/types";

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
            if (!node || (node.nodeType !== "function" && node.nodeType !== "state")) return false;
            return node.node.code.uuid === uuid;
        });

        if(!fromNode) return acc;

        const node = parsedNodes[fromNode]!;
        const codeObject = (node.node as WorkspaceFunction | WorkspaceState).code;
        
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
    const workflows: Record<string, WorkflowTab> = {};
    Object.values(parsedNodes).forEach(node => {
        if (node.nodeType === "trigger" || node.nodeType === "receiver") {
            const workflowNodes = (node.node as any).workflowNodes || [];
            workflows[node.nodeId] = {
                initiatorId: node.nodeId,
                initiatorName: node.nodeName,
                workflowNodeIds: workflowNodes,
                activeWorkflowNodes: new Set<string>()
            };
        }
    });

    const { state, editor } = useEditorState(parsedNodes, parsedCodes, workspace.gameId, workflows);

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