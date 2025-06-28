"use client";

import { NodeFlow, Workspace, WorkspaceNode } from "~/server/db/schema";
import Sidebar from "./nodes/sidebar";
import { Dispatch, useEffect, useReducer } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import ListView from "./nodes/listview";
import GraphView from "./nodes/graphview";
import TableView from "./nodes/tableview";
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from "~/app/components/ui/resizable";

export type EditorNode = {
    node: WorkspaceNode;
    code?: string;
    url: string;
    flow: {
        references: string[];
        referencedBy: string[];
    }
}

export type EditorState = {
    gameId: number;
    nodes: { [key: string]: EditorNode };
    nodeFlow: NodeFlow;

    current: EditorNode;

    saving: boolean; // true if going through saving logic / requests
    opening: boolean; // true if opening a file and sending requests

    cameraX: number; // x position of camera
    cameraY: number; // y position of camera
    cameraZoom: number; // zoom level of camera

    nodeView: "list" | "graph" | "table"; // view of nodes

    error?: string;
    success?: string;
};

export type EditorStateDispatch = Dispatch<Omit<Parameters<typeof editorStateDispatch>[1], "dispatch">>;

function editorStateDispatch(
    state: EditorState,
    { action, content, dispatch, callback }: {
        action: "error" | "success" | "clear" | "edit" | "open" | "load" | "loaded"| "save" | "saved" | "delete" | "create" | "created" | "rename" | "type",
        content?: any,
        dispatch: EditorStateDispatch,
        callback?: (...args: any[]) => void
    }
): EditorState {
    console.log(action);
    if(action == "clear") {
        const newState = { ...state };
        delete newState["error"];
        delete newState["success"];
        return newState;
    }

    if(action == "error") return { ...state, error: content ?? "There was an error with that request" };
    if(action == "success") return { ...state, success: content ?? "Successfully completed request" };
    if(action == "save") return { ...state, saving: true };
    if(action == "saved") return { ...state, saving: false, success: "Your code was saved successfully" };

    if(action == "edit" && typeof content == "string") {
        state.current.code = content;
        
        return { ...state };
    }

    if(action == "load") {
        const node = state.nodes[content];
        if(!node) return state;
        if(node.code) {
            callback?.();
            return state;
        }

        fetch(node.url).then(res => res.text()).then(code => {
            dispatch({
                action: "loaded",
                content: { code, nodeId: node.node.nodeId }
            });

            callback?.();
        });

        return state;
    }

    if(action == "delete") {
        if(!(content in state.nodes)) return state;
        delete state.nodes[content];
        dispatch({ action: "open" });
        return { ...state };
    }

    if(action == "type") {
        if(typeof content != "string") return state;

        const settings = state.current.node.nodeSettings;
        if(settings.returnType !== content) settings.returnType = content;
        if(settings.type !== content) settings.type = content;

        return { ...state };
    }

    if(action == "open") {
        const node = typeof content == "string"
            ? state.nodes[content]
            : state.nodes[Object.keys(state.nodes)[0] ?? ""];
        if(!node || (!node.url && !node.code)) return { ...state, error: "No nodes found" };

        if(node.code) return { ...state, current: node };

        dispatch({ action: "load", content: node.node.nodeId });
        
        return { ...state, current: node };
    }
    
    if(action == "loaded") {
        const node = state.nodes[content?.nodeId ?? ""];
        if(!node) return state;
        node.code = content?.code ?? "";

        return {  ...state };
    }

    if(action == "rename") {
        return {
            ...state,
            current: {
                ...state.current,
                node: {
                    ...state.current.node,
                    nodeSettings: {
                        ...state.current.node.nodeSettings,
                        name: content ?? "Node " + state.current.node.nodeId
                    }
                }
            }
        };
    }

    if(action == "create") {
        if(!(typeof content == "object" && "nodeType" in content && "nodeName" in content)) return state;
        
        // Since we can't use hooks inside a reducer, we need to make the TRPC call directly
        fetch("/api/trpc/workspace.createNode", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                json: {
                    gameId: state.gameId,
                    nodeType: content.nodeType,
                    nodeName: content.nodeName,
                }
            })
        })
        .then(res => res.json())
        .then(res => {
            if(res.result?.data) {
                dispatch({
                    action: "created",
                    content: res.result.data
                });
            }
        });

        return { ...state, opening: true };
    }

    if(action == "created") {
        if(!(typeof content == "object" && "nodeId" in content)) return state;
        const newNodes = { ...state.nodes };
        newNodes[content.nodeId] = { node: content, code: "", url: "", flow: { references: [], referencedBy: [] } };
        return { 
            ...state, 
            nodes: newNodes,
            current: newNodes[content.nodeId]!
        };
    }

    return state;
}

/**
 * Create a useReducer wrapper to allow asynchronous code to run and call dispatch when finished
 * @returns useReducer wrapper
 */
function useThunkReducer(initialState: EditorState): [EditorState, EditorStateDispatch] {
    const [state, dispatch] = useReducer(editorStateDispatch, initialState);

    // Attach the dispatch function to the input of itself, letting it be called by itself
    const thunkDispatch = (action: Omit<Parameters<typeof editorStateDispatch>[1], "dispatch">) =>
        dispatch({ ...action, dispatch: thunkDispatch});

    return [state, thunkDispatch];
}

function buildEditorNodes(nodes: WorkspaceNode[], nodeUrls: { nodeId: string, url: string }[], nodeFlow: NodeFlow): { [key: string]: EditorNode } {
    const nodeMap = nodes.reduce((acc, node) => {
        acc[node.nodeId] = {
            node,
            code: "",
            url: "",
            flow: {
                references: [],
                referencedBy: []
            }
        };
        return acc;
    }, {} as { [key: string]: EditorNode });

    for(const node of nodeUrls) {
        const nodeData = nodeMap[node.nodeId];
        if(nodeData) nodeData.url = node.url;
    }

    for(const [parentId, children] of Object.entries(nodeFlow ?? {})) {
        const parent = nodeMap[parentId];
        if(!parent) continue;

        for(const childId of children) {
            const child = nodeMap[childId];
            if(!child) continue;

            parent.flow.references.push(childId);
            child.flow.referencedBy.push(parentId);
        }
    }

    return nodeMap;
}

export function CodeEditor({ workspace, nodes }: { workspace: Workspace, nodes: { nodeId: string, url: string }[] }) {
    if(!workspace.nodes || !workspace.nodeFlow) return null;
    const { toast } = useToast();

    const nodeMap = buildEditorNodes(workspace.nodes, nodes, workspace.nodeFlow);

    const [editorState, editorStateDispatch] = useThunkReducer({
        gameId: workspace.gameId,
        nodes: nodeMap,
        nodeFlow: workspace.nodeFlow,
        current: nodeMap[workspace.nodes[0]!.nodeId]!,
        saving: false,
        opening: false,
        cameraX: 0,
        cameraY: 0,
        cameraZoom: 1,
        nodeView: "list",
        error: undefined,
        success: undefined,
    });

    useEffect(() => editorStateDispatch({ action: "open" }), []);

    useEffect(() => {
        if(!editorState.error) return;
        toast({
            title: "Uh oh!",
            description: editorState.error,
            variant: "destructive",
            onOpenChange: (open) => { if(!open) editorStateDispatch({ action: "clear" }) }
        });
    }, [editorState.error]);

    useEffect(() => {
        if(!editorState.success) return;
        toast({
            title: "Success!",
            description: editorState.success,
            className: "bg-green-300",
            onOpenChange: (open) => { if(!open) editorStateDispatch({ action: "clear" }) }
        });
    }, [editorState.success]);
    
    return (
        <main className="flex flex-row dark:bg-slate-900 dark:text-m-white h-[calc(100vh-112px)]">
            <ResizablePanelGroup direction="horizontal" className="rounded-lg border w-full h-full">
                <ResizablePanel defaultSize={50} className="h-full" minSize={20}>
                    <Sidebar editorState={editorState} editorStateDispatch={editorStateDispatch} />
                </ResizablePanel>
                <ResizableHandle />
                <ResizablePanel className="h-full" minSize={20} defaultSize={75}>
                    { editorState.nodeView == "list" && (<ListView editorState={editorState} editorStateDispatch={editorStateDispatch} />) }
                    { editorState.nodeView == "graph" && (<GraphView editorState={editorState} editorStateDispatch={editorStateDispatch} />) }
                    { editorState.nodeView == "table" && (<TableView editorState={editorState} editorStateDispatch={editorStateDispatch} />) }  
                </ResizablePanel>
            </ResizablePanelGroup>
        </main>
    );
}