import { NodeFlow, Workspace, WorkspaceNode } from "~/server/db/schema";
import Sidebar from "./nodes/sidebar";
import { Dispatch, useEffect, useReducer } from "react";
import { useToast } from "~/app/components/hooks/use-toast";

export type EditorState = {
    gameId: number;
    nodes: { [key: string]: { node: WorkspaceNode, code: string } };
    nodeFlow: NodeFlow;

    current: {
        node: WorkspaceNode; // current node
        code: string; // code of current node
    };

    saving: boolean; // true if going through saving logic / requests
    loading: boolean; // true if opening a file and sending requests

    cameraX: number; // x position of camera
    cameraY: number; // y position of camera
    cameraZoom: number; // zoom level of camera

    error?: string;
    success?: string;
};

export type EditorStateDispatch = Dispatch<Omit<Parameters<typeof editorStateDispatch>[1], "dispatch">>;

function editorStateDispatch(
    state: EditorState,
    { action, content, dispatch }: {
        action: "error" | "success" | "clear" | "edit" | "open" | "opened" | "save" | "saved" | "delete" | "create" | "rename",
        content?: any,
        dispatch: EditorStateDispatch
    }
): EditorState {
    if(action == "clear") {
        delete state["error"];
        delete state["success"];
        return { ...state }
    }

    if(action == "error") return { ...state, error: content ?? "There was an error with that request" };
    if(action == "success") return { ...state, success: content ?? "Successfully completed request" };
    if(action == "save") return { ...state, saving: true };
    if(action == "saved") return { ...state, saving: false, success: "Your code was saved successfully" };

    if(action == "edit" && typeof content == "string") {
        state.current.code = content;
        return { ...state };
    }

    if(action == "delete") {
        delete state.nodes[state.current.node.nodeId];
        dispatch({ action: "open" });
        return { ...state };
    }

    if(action == "open") {
        const node = typeof content == "string"
            ? state.nodes[content]
            : state.nodes[Object.keys(state.nodes)[0] ?? ""];

        if(node) state.current = { node: node.node, code: node.code };
        else state.error = "No nodes found";
        return { ...state };
    }

    if(action == "rename") {
        state.current.node.nodeSettings.name = content ?? "Node " + state.current.node.nodeId;
        return { ...state };
    }

    if(action == "create") {
        const node: WorkspaceNode = {
            nodeId: crypto.randomUUID(),
            nodeType: "function",
            nodeSettings: {},
            nodeX: 0,
            nodeY: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
            workspaceId: state.gameId,
        };

        state.nodes[node.nodeId] = { node, code: "" };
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

export function CodeEditor({ workspace }: { workspace: Workspace }) {
    if(!workspace.nodes || !workspace.nodeFlow) return null;
    
    const { toast } = useToast();

    const nodeMap = workspace.nodes.reduce((acc, node) => {
        acc[node.nodeId] = { node, code: "" };
        return acc;
    }, {} as { [key: string]: { node: WorkspaceNode, code: string } });

    const [editorState, editorStateDispatch] = useThunkReducer({
        gameId: workspace.gameId,
        nodes: nodeMap,
        nodeFlow: workspace.nodeFlow,
        current: { node: workspace.nodes[0]!, code: "" },
        saving: false,
        loading: false,
        cameraX: 0,
        cameraY: 0,
        cameraZoom: 1,
        error: undefined,
        success: undefined,
    });

    useEffect(() => editorStateDispatch({ action: "open" }), [editorStateDispatch]);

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
        <main className="flex flex-row dark:bg-m-primary-blueshift dark:text-m-white">
            <aside className="w-64 h-full">
                <Sidebar editorState={editorState} editorStateDispatch={editorStateDispatch} />
            </aside>
        </main>
    );
}