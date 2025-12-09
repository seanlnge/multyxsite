"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { EditorState, EditorStateAPI, WorkspaceCode, WorkspaceNode, Tab, DisplayNodeType } from "./types";
import { useEditorState } from "./useeditor";
import { isNodeType, isDisplayNodeType } from "../utils";
import type { Workspace as WorkspaceModel } from "~/server/db/schema";
import type { WorkspaceWorkflowGroup } from "~/server/workspace/extras";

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
    workspace: { nodes: WorkspaceNode[]; gameId: number; template: WorkspaceModel["template"]; workflowGroups?: WorkspaceWorkflowGroup[] };
    codes: Record<string, string>;
}) {
    // Turn list of nodes into { [nodeId]: WorkspaceNode }
    const parsedNodes = workspace.nodes?.reduce((acc: Record<string, WorkspaceNode>, node: WorkspaceNode) => {
        acc[node.nodeId] = node;
        return acc;
    }, {} as Record<string, WorkspaceNode>) ?? {};

    // Parse codes for function, state, script, and display action nodes
    const parsedCodes = Object.values(parsedNodes).reduce((acc: Record<string, WorkspaceCode>, node) => {
        if (!node) return acc;
        
        // Handle function, state, and script nodes
        if (isNodeType(node, "function") || isNodeType(node, "state") || isNodeType(node, "script")) {
            const codeUuid = node.node.code.uuid;
            const url = codes[codeUuid];
            if (url) {
                acc[codeUuid] = {
                    code: null,
                    initialCode: null,
                    url: url,
                    uuid: codeUuid,
                    fromNode: node.nodeId,
                    language: node.node.code.language ?? "ts",
                    persistent: false,
                    codeName: node.nodeName,
                    references: node.node.code.references ?? [],
                    async: node.node.code.async ?? false
                };
            }
        }
        
        // Handle display nodes (initialize, update, and actions)
        if (isDisplayNodeType(node.nodeType)) {
            const nodeData = (node as WorkspaceNode<DisplayNodeType>).node;
            
            // Check initialize lifecycle
            if (nodeData.initialize?.uuid) {
                const codeUuid = nodeData.initialize.uuid;
                const url = codes[codeUuid];
                if (url) {
                    acc[codeUuid] = {
                        code: null,
                        initialCode: null,
                        url: url,
                        uuid: codeUuid,
                        fromNode: node.nodeId,
                        language: nodeData.initialize.language ?? "js",
                        persistent: false,
                        codeName: `${node.nodeName}.initialize`,
                        references: nodeData.initialize.references ?? [],
                        async: nodeData.initialize.async ?? false
                    };
                }
            }
            
            // Check update lifecycle
            if (nodeData.update?.uuid) {
                const codeUuid = nodeData.update.uuid;
                const url = codes[codeUuid];
                if (url) {
                    acc[codeUuid] = {
                        code: null,
                        initialCode: null,
                        url: url,
                        uuid: codeUuid,
                        fromNode: node.nodeId,
                        language: nodeData.update.language ?? "js",
                        persistent: false,
                        codeName: `${node.nodeName}.update`,
                        references: nodeData.update.references ?? [],
                        async: nodeData.update.async ?? false
                    };
                }
            }
            
            // Check custom actions
            if (nodeData.actions) {
                for (const [actionName, action] of Object.entries(nodeData.actions)) {
                    if (action && typeof action === 'object' && 'uuid' in action) {
                        const actionData = action as { uuid: string; language?: string; references?: string[]; async?: boolean };
                        const codeUuid = actionData.uuid;
                        const url = codes[codeUuid];
                        if (url) {
                            acc[codeUuid] = {
                                code: null,
                                initialCode: null,
                                url: url,
                                uuid: codeUuid,
                                fromNode: node.nodeId,
                                language: (actionData.language ?? "js") as "ts" | "js" | "html" | "css",
                                persistent: false,
                                codeName: `${node.nodeName}.${actionName}`,
                                references: actionData.references ?? [],
                                async: actionData.async ?? false
                            };
                        }
                    }
                }
            }
        }
        
        return acc;
    }, {} as Record<string, WorkspaceCode>);

    // Build tabs from workflow groups and displays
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
        // Backward compatibility: create one group per initiator
        Object.values(parsedNodes).forEach(node => {
            if (isNodeType(node, "trigger") || isNodeType(node, "receiver")) {
                tabs[node.nodeId] = {
                    id: node.nodeId,
                    label: node.nodeName,
                    type: "workflowGroup",
                    headIds: [node.nodeId],
                    headPositions: { [node.nodeId]: { x: 0, y: 0 } },
                };
            }
        });
    }

    Object.values(parsedNodes).forEach(node => {
        if(isNodeType(node, "display")) {
            tabs[node.nodeId] = {
                id: node.nodeId,
                label: node.nodeName,
                type: "display",
                nodes: node.node.children.map(id => parsedNodes[id]).filter(node => node !== undefined)
            };
        }
    });

    const { state, editor } = useEditorState(parsedNodes, parsedCodes, workspace.gameId, workspace.template, tabs);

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