"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { EditorState, EditorStateAPI, WorkspaceCode, WorkspaceNode, Tab } from "./types";
import { useEditorState } from "./useeditor";
import { isNodeType, isDisplayNodeType } from "../utils";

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

    // Parse codes for function, state, script, and display action nodes
    const parsedCodes = Object.entries(codes).reduce((acc: Record<string, WorkspaceCode>, [uuid, url]) => {
        // Try to find the code in function, state, or script nodes first
        let fromNode = Object.keys(parsedNodes).find(nodeId => {
            const node = parsedNodes[nodeId];
            if (!node || (!isNodeType(node, "function") && !isNodeType(node, "state") && !isNodeType(node, "script"))) return false;
            return node.node.code.uuid === uuid;
        });

        if (fromNode) {
            const node = parsedNodes[fromNode]!;
            const codeObject = isNodeType(node, "function") ? node.node.code : isNodeType(node, "state") ? node.node.code : isNodeType(node, "script") ? node.node.code : undefined;
            if (codeObject) {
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
            }
        }

        // Try to find the code in display action nodes
        for (const nodeId of Object.keys(parsedNodes)) {
            const node = parsedNodes[nodeId];
            if (!node || !isDisplayNodeType(node.nodeType)) continue;
            
            const actions = (node.node as any).actions;
            if (!actions) continue;

            // Check each action to see if it matches the uuid
            for (const [actionName, action] of Object.entries(actions)) {
                if (action && typeof action === 'object' && 'uuid' in action && (action as { uuid: string }).uuid === uuid) {
                    const actionCode = action as { uuid: string; references?: string[]; language?: "ts" | "js" | "html" | "css"; async?: boolean };
                    acc[uuid] = {
                        code: null,
                        initialCode: null,
                        url: url,
                        uuid: uuid,
                        fromNode: nodeId,
                        language: (actionCode?.language ?? "ts") as "ts" | "js" | "html" | "css",
                        persistent: false,
                        codeName: `${node.nodeName}.${actionName}`,
                        references: actionCode?.references ?? [],
                        async: actionCode?.async ?? false
                    };
                    return acc;
                }
            }
        }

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