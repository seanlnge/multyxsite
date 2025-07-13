"use client";

import { Workspace, WorkspaceNode } from "~/server/db/schema";
import { Dispatch, useEffect, useReducer } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import ListView from "./views/listview";
import GraphView from "./views/graphview";
import TableView from "./views/tableview";
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from "~/app/components/ui/resizable";
import CodeEditor from "./code";
import Modal from "./modals/modal";

export type EditorState = {
    gameId: number;
    nodes: { [key: string]: WorkspaceNode };

    codes: { [key: string]: {
        code: string | null;
        initialCode: string | null;
        url: string;
    } }; // uuid to code

    openCodes: string[]; // uuids of codes that are open
    activeCode: string | undefined; // uuid of the active code

    current: WorkspaceNode | undefined;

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
        action: "error" | "success" | "clear" | "edit" | "openNode" | "openCode" | "load" | "loaded" | "save" | "saved" | "delete" | "create" | "created" | "rename",
        content?: any,
        dispatch: EditorStateDispatch,
        callback?: (...args: any[]) => void
    }
): EditorState {
    console.log(action);

    if(action == "clear") return { ...state, error: undefined, success: undefined };
    if(action == "error") return { ...state, error: content ?? "There was an error with that request" };
    if(action == "success") return { ...state, success: content ?? "Successfully completed request" };
    if(action == "save") return { ...state, saving: true };
    if(action == "saved") return { ...state, saving: false, success: "Your code was saved successfully" };

    if(action == "edit") {
        if(!(typeof content == "object" && "codeUuid" in content && "code" in content)) return state;
        const codeObject = state.codes[content.codeUuid];
        if(!codeObject) return state;
        codeObject.code = content.code;
        return { ...state };
    }

    if(action == "load") {
        if(!state.codes[content]) return { ...state, error: "File was not found" };
        
        if(state.codes[content].code) {
            callback?.();
            return state;
        }

        fetch(state.codes[content].url).then(res => res.text()).then(code => {
            dispatch({
                action: "loaded",
                content: { code, codeUuid: content }
            });
            callback?.();
        });

        return state;
    }
    
    if(action == "loaded") {
        if(!(typeof content == "object" && "codeUuid" in content && "code" in content)) return state;
        const codeObject = state.codes[content.codeUuid];
        if(!codeObject) return { ...state, error: "File was not found" };
        codeObject.code = content.code;
        codeObject.initialCode = content.code;

        return {  ...state };
    }

    if(action == "delete") {
        if(!(content in state.nodes)) return state;
        delete state.nodes[content];
        dispatch({ action: "openNode" });
        return { ...state };
    }

    if(action == "openNode") {
        const node = typeof content == "string"
            ? state.nodes[content]
            : state.nodes[Object.keys(state.nodes)[0] ?? ""];

        if(!node) return { ...state, error: "No nodes found" };
        return { ...state, current: node };
    }

    if(action == "openCode") {
        if(!(typeof content == "string")) return state;
        return { ...state, openCodes: [...state.openCodes, content], activeCode: content };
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

export function MainEditor({ workspace, codes }: { workspace: Workspace, codes: { [key: string]: string } }) {
    if(!workspace.nodes) return null;
    const { toast } = useToast();

    const parsedNodes = workspace.nodes.reduce((acc, node) => {
        acc[node.nodeId] = node;
        return acc;
    }, {} as { [key: string]: WorkspaceNode });

    const parsedCodes = Object.entries(codes).reduce((acc, [uuid, url]) => {
        acc[uuid] = {
            code: null,
            initialCode: null,
            url: url
        };
        return acc;
    }, {} as { [key: string]: { code: string | null, initialCode: string | null, url: string } });

    const [editorState, editorStateDispatch] = useThunkReducer({
        gameId: workspace.gameId,
        nodes: parsedNodes,
        codes: parsedCodes,
        openCodes: [],
        activeCode: undefined,
        current: undefined,
        saving: false,
        opening: false,
        cameraX: 0,
        cameraY: 0,
        cameraZoom: 1,
        nodeView: "list",
        error: undefined,
        success: undefined,
    });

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
        <main className="flex flex-row bg-m-white dark:bg-m-black dark:text-m-white h-[calc(100vh-112px)]">
            <ResizablePanelGroup direction="horizontal" className="rounded-lg border w-full h-full bg-m-white/80 dark:bg-m-black/80">
                <ResizablePanel className="h-full flex flex-row" minSize={20} defaultSize={75}>
                    { editorState.nodeView == "list" && (<ListView editorState={editorState} editorStateDispatch={editorStateDispatch} />) }
                    { editorState.nodeView == "graph" && (<GraphView editorState={editorState} editorStateDispatch={editorStateDispatch} />) }
                    { editorState.nodeView == "table" && (<TableView editorState={editorState} editorStateDispatch={editorStateDispatch} />) }
                    
                    { editorState.current && <Modal node={editorState.current} editorState={editorState} editorStateDispatch={editorStateDispatch} /> }  
                </ResizablePanel>

                <ResizableHandle />

                <ResizablePanel className="h-full" minSize={20} defaultSize={75}>
                    <CodeEditor editorState={editorState} editorStateDispatch={editorStateDispatch} />
                </ResizablePanel>
            </ResizablePanelGroup>
        </main>
    );
}