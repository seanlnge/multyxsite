"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { EditorState, EditorStateAPI, WorkspaceCode, WorkspaceNode, Tab } from "./types";
import { useEditorState } from "./useeditor";
import { isNodeType, randomUUID } from "../utils";
import type { Workspace as WorkspaceModel } from "~/server/db/schema";
import type { WorkspaceWorkflowGroup } from "~/server/workspace/nodes";

// Context for the editor state
type EditorContextType = {
    state: EditorState;
    editor: EditorStateAPI;
};

const EditorContext = createContext<EditorContextType | undefined>(undefined);

// Default workflow group ID
const DEFAULT_WORKFLOW_GROUP_ID = "default-workflow";

// Provider component
export function ClientEditorProvider({ 
    children, 
    workspace, 
    codes 
}: { 
    children: ReactNode;
    workspace: { nodes: WorkspaceNode[]; gameId: number; template: WorkspaceModel["template"]; workflowGroups?: WorkspaceWorkflowGroup[] };
    codes: Record<string, string>;
}) {
    // Turn list of nodes into { [nodeId]: WorkspaceNode }
    const parsedNodes = workspace.nodes?.reduce((acc: Record<string, WorkspaceNode>, node: WorkspaceNode) => {
        acc[node.nodeId] = node;
        return acc;
    }, {} as Record<string, WorkspaceNode>) ?? {};

    // Parse codes for script nodes
    const parsedCodes = Object.values(parsedNodes).reduce((acc: Record<string, WorkspaceCode>, node) => {
        if (!node) return acc;
        
        // Handle script nodes
        if (isNodeType(node, "script")) {
            const codeUuid = node.node.code.uuid;
            const url = codes[codeUuid];
            if (url) {
                acc[codeUuid] = {
                    code: null,
                    initialCode: null,
                    url: url,
                    uuid: codeUuid,
                    fromNode: node.nodeId,
                    language: "ts",
                    persistent: false,
                    codeName: node.nodeName,
                    references: node.node.code.references ?? [],
                    async: node.node.code.async ?? false
                };
            }
        }
        
        return acc;
    }, {} as Record<string, WorkspaceCode>);

    // Build tabs from workflow groups
    const tabs: Record<string, Tab> = {};

    const workflowGroups = workspace.workflowGroups ?? [];
    if (workflowGroups.length > 0) {
        workflowGroups.forEach(group => {
            tabs[group.id] = {
                id: group.id,
                label: group.label,
                type: "workflowGroup",
                headIds: group.headIds,
                headPositions: group.headPositions ?? {},
            };
        });
    } else {
        // Check if there are any triggers to create groups for
        const triggers = Object.values(parsedNodes).filter(node => isNodeType(node, "trigger"));
        
        if (triggers.length > 0) {
            // Create one group per trigger (backward compatibility)
            triggers.forEach(node => {
                tabs[node.nodeId] = {
                    id: node.nodeId,
                    label: node.nodeName,
                    type: "workflowGroup",
                    headIds: [node.nodeId],
                    headPositions: { [node.nodeId]: { x: 0, y: 0 } },
                };
            });
        } else {
            // Create a default empty workflow group
            tabs[DEFAULT_WORKFLOW_GROUP_ID] = {
                id: DEFAULT_WORKFLOW_GROUP_ID,
                label: "Main Workflow",
                type: "workflowGroup",
                headIds: [],
                headPositions: {},
            };
        }
    }

    // Determine initial active tab - use first workflow group
    const firstTabId = Object.keys(tabs)[0] ?? DEFAULT_WORKFLOW_GROUP_ID;

    const { state, editor } = useEditorState(parsedNodes, parsedCodes, workspace.gameId, workspace.template, tabs, firstTabId);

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