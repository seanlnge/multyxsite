"use client";

import { NodeFlow, Workspace, WorkspaceNode } from "~/server/db/schema";
import Sidebar from "./nodes/sidebar";
import { Dispatch, useEffect, useReducer } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import ListView from "./nodes/listview";
import GraphView from "./nodes/graphview";
import TableView from "./nodes/tableview";
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from "~/app/components/ui/resizable";

export type EditorState = {
    gameId: number;
    nodes: { [key: string]: { node: WorkspaceNode, code?: string, url: string } };
    nodeFlow: NodeFlow;

    current: {
        node: WorkspaceNode; // current node
        code: string; // code of current node
    };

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
    { action, content, dispatch }: {
        action: "error" | "success" | "clear" | "edit" | "open" | "opened" | "save" | "saved" | "delete" | "create" | "created" | "rename" | "type",
        content?: any,
        dispatch: EditorStateDispatch
    }
): EditorState {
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
        console.log(content);
        return { 
            ...state, 
            current: { 
                ...state.current, 
                code: content 
            } 
        };
    }

    if(action == "delete") {
        const newNodes = { ...state.nodes };
        delete newNodes[state.current.node.nodeId];
        dispatch({ action: "open" });
        return { ...state, nodes: newNodes };
    }

    if(action == "type") {
        return {
            ...state,
            current: {
                ...state.current,
                node: {
                    ...state.current.node,
                    nodeSettings: {
                        ...state.current.node.nodeSettings,
                        ...(content.arguments && { arguments: content.arguments }),
                        ...(content.returnType && { returnType: content.returnType }),
                        ...(content.type && { type: content.type })
                    }
                }
            }
        };
    }

    if(action == "open") {
        const node = typeof content == "string"
            ? state.nodes[content]
            : state.nodes[Object.keys(state.nodes)[0] ?? ""];
        if(!node || (!node.url && !node.code)) return { ...state, error: "No nodes found" };

        if(node.code) return { ...state, current: { node: node.node, code: node.code } };

        fetch(node.url, {
            method: "GET"
        }).then(res => res.text()).then(code => {
            dispatch({
                action: "opened",
                content: { code, nodeId: node.node.nodeId }
            });
        });
        
        return { ...state, current: { node: node.node, code: "" } };
    }
    
    if(action == "opened") {
        if(!(typeof content == "object" && "code" in content && "nodeId" in content)) return state;
        const node = state.nodes[content.nodeId];
        if(!node) return state;
        
        const newNodes = { ...state.nodes };
        newNodes[content.nodeId] = { ...node, code: content.code };
        
        return { 
            ...state, 
            nodes: newNodes,
            current: state.current.node.nodeId == content.nodeId 
                ? { ...state.current, code: content.code }
                : state.current
        };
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
        newNodes[content.nodeId] = { node: content, code: "", url: "" };
        return { 
            ...state, 
            nodes: newNodes,
            current: { node: content, code: "" }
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

export function CodeEditor({ workspace, nodes }: { workspace: Workspace, nodes: { nodeId: string, url: string }[] }) {
    if(!workspace.nodes || !workspace.nodeFlow) return null;
    const { toast } = useToast();

    const nodeMap = workspace.nodes.reduce((acc, node) => {
        acc[node.nodeId] = { node, url: "" };
        return acc;
    }, {} as { [key: string]: { node: WorkspaceNode, code?: string, url: string } });

    for(const node of nodes) {
        const nodeData = nodeMap[node.nodeId];
        if(nodeData) nodeData.url = node.url;
    }

    const [editorState, editorStateDispatch] = useThunkReducer({
        gameId: workspace.gameId,
        nodes: nodeMap,
        nodeFlow: workspace.nodeFlow,
        current: { node: workspace.nodes[0]!, code: "" },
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
        <main className="flex flex-row dark:bg-m-primary-blueshift dark:text-m-white h-[calc(100vh-112px)]">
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