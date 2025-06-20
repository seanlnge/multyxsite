"use client";

import { Folder, FilePlus2, FolderPlus, Save, ArrowDownToLine, Loader2 } from "lucide-react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/hooks/use-toast";
import { Popover, PopoverContent, PopoverTrigger, PopoverClose } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";

import Editor, { Monaco } from '@monaco-editor/react';
import nightOwl from "../nightowl.json";

import { type Dispatch, useEffect, useReducer, useState } from "react";

import { DirectoryBreadcrumb } from "./directory";
import { MultyxTypeDeclaration } from "../multyx";
import { FileIcon, FileNode } from "./filenode";
import { FileStructure, EditorChanges, FolderStructure, isFile, LoadFile, SaveChanges } from './filestore';
import { ExtensionToLanguage } from "~/lib/utils";
import { api } from "~/trpc/react";

export type EditorState = {
    gameId: number,
    server: FolderStructure, // all server code / urls
    client: FolderStructure, // all client code / urls
    changes: EditorChanges, // map between client filename to change
    space: "server" | "client", // which workspace we are in
    path: string[], // path to current open file
    name?: string, // name of current open file
    content?: string, // content in current open file
    language?: string, // language of current open file
    saving: boolean, // true if going through saving logic / requests
    loading: boolean, // true if opening a file and sending requests
    itemCreatePath: string[], // path to create new file/folder in
    itemCreateName: string, // name of new file/folder being created
    error?: string,
    success?: string,
};

export type EditorStateDispatch = Dispatch<Omit<Parameters<typeof editorStateDispatch>[1], "dispatch">>;
/**
 * Dispatch function for keeping track of the file state using useReducer 
 * @param state State of the file structure
 * @param param1 Possible actions to take in dispatch along with data for specific action to work with
 * @returns New state of file structure 
 */
function editorStateDispatch(
    state: EditorState,
    { action, path, content, dispatch }: {
        action: "error" | "clear" | "edit" | "open" | "opened" | "save" | "saved" | "delete" | "create" | "rename" | "change space" | "open random" | "edit item create",
        path?: string[],
        content?: string,
        dispatch: EditorStateDispatch
    }
): EditorState {
    if(action == "clear") {
        delete state["error"];
        delete state["success"];
        return { ...state }
    }

    if(action == "error") return { ...state, error: content ?? "There was an error with that request" };

    if(action == "save") return { ...state, saving: true };

    // Change the path of the file/folder being created
    if(action == "edit item create" && path) return { ...state, itemCreatePath: path };

    // Change the name of the file/folder being created
    if(action == "edit item create" && content) return { ...state, itemCreateName: content };
    
    // Changing what part of the workspace is being worked on
    if(action == "change space" && (content == "server" || content == "client")) return { ...state, space: content };

    // Creating a file/folder
    if(action == "create") {
        // Ensure file is valid
        const path = state.itemCreatePath;
        const name = state.itemCreateName;
        if((state.space == "server" && (name == "buildspec.yml" || name == "Dockerfile")) || name.includes("/")) {
            return { ...state, error: "Cannot create a file with that name!" };
        }

        let parent: FolderStructure = state[state.space];
        for(const prop of path) {
            const nl: FileStructure | FolderStructure | undefined = parent.children.find(x => x.name === prop);
            if(!nl || isFile(nl)) return state;
            parent = nl;
        }
        
        if(content === "folder") {
            parent.children.push({ name, children: [] });
        } else {
            const filename = [...path, name].join("/");
            parent.children.push({ name, content: "", url: "" });
            state.changes[state.space].set(filename, { status: "created", content: "" });
        }

        dispatch({ action: "open", path: [...path, name] });
        return state;
    }

    // Code has successfully saved to S3 (called from thunk reducer callback)
    if(action == "saved") return {
        ...state,
        changes: { client: new Map(), server: new Map() },
        saving: false,
        success: "Your code was saved successfully"
    };

    // Opening up random file
    if(action == "open random") {
        // Breadth-first search through files 
        const bfs = (folder: FolderStructure, path: string[] = []) => {
            const next: FolderStructure[] = [];
            for(const child of folder.children) {
                if(isFile(child)) {
                    dispatch({ action: "open", path: [...path, child.name] });
                    return true;
                }
                next.push(child);
            }

            for(const folder of next) if(bfs(folder, [...path, folder.name])) return true;
            return false;
        }

        bfs(state[state.space]);
        return state;
    }

    // All of the code below requires working with the FileStructure of the item
    if(!path) path = state.path;
    let parent: FolderStructure = state[state.space];
    let child: FileStructure | FolderStructure = state[state.space];

    for(const prop of path) {
        if(isFile(child)) return state;
        const nl: FileStructure | FolderStructure | undefined = child.children.find(x => x.name === prop);
        if(!nl) return state;
        
        parent = child;
        child = nl;
    }
    const filename = path.join('/');
    
    // Opening up a file
    if(action == "open" && isFile(child) && path) {
        if(child.content || !child.url) {
            state.content = child.content;
        } else if(state.loading == false) {
            LoadFile(child.url, dispatch);
            state.loading = true;
        } else return state;

        const extension = path.slice(-1)[0]?.split(".").slice(-1)[0];
        return {
            ...state,
            path,
            language: ExtensionToLanguage(extension ?? "")
        };
    }

    // Code has loaded in from S3 (called from thunk reducer callback)
    if(action == "opened" && isFile(child) && content !== undefined) {
        const change = state.changes[state.space].get(filename);
        if(change?.status == "created") {
            change.content = content;
            return state; // don't return new state, no need for react to rerender
        }
        
        child.content = content;
        return {
            ...state,
            content,
            loading: false
        };
    }

    if(action == "edit" && isFile(child) && content) {
        child.content = content;
        const change = state.changes[state.space]?.get(filename);

        if(change?.status == "deleted") change.status = "updated";
        else if(change) change.content = content;
        else state.changes[state.space].set(filename, { status: "updated", content });
        return { ...state, content };
    }

    // Deleting a file/folder
    if(action == "delete" && path) {
        state.changes[state.space].set(filename, { status: "deleted", content: "" });
        
        const index = parent.children.findIndex(c => c == child);
        if(index == -1) return state;
        parent.children.splice(index, 1);

        // If deleting file that is currently opened, open another random file
        if(path.join("/") === state.path.join("/")) {
            dispatch({ action: "open random" });
        }

        return { ...state };
    }

    // Changing the name of the file/folder
    if(action == "rename" && content) {
        const store = (node: FileStructure | FolderStructure, opath: string[], npath: string[]) => {
            if(!isFile(node)) return node.children.forEach(
                x => store(x, [...opath, x.name], [...npath, x.name])
            );
            state.changes[state.space].set(opath.join('/'), { status: "deleted", content: "" });
            state.changes[state.space].set(npath.join('/'), { status: "created", content: node.content ?? "" });
            node.name = content;
            if(!node.content) LoadFile(node.url, dispatch);
        }
        store(child, path, [...path.slice(0, -1), content]);
        return { ...state };
    }

    return { ...state, error: "There was an issue with that request" };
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

export function CodeEditor({ workspace }: {
    workspace: {
        server: FolderStructure,
        client: FolderStructure,
        gameId: number,
    }
}) {
    const { toast } = useToast();
    const [theme, setTheme] = useState("light");

    // The editor state along with a dispatch with actionable events to change editor state
    const [editorState, editorStateChange] = useThunkReducer({
        gameId: workspace.gameId,
        server: workspace.server,
        client: workspace.client,
        changes: { client: new Map(), server: new Map() },
        space: "server",
        path: [],
        language: "",
        saving: false,
        loading: false,
        itemCreatePath: [],
        itemCreateName: ""
    });

    const { refetch } = api.workspace.getPresignedSaves.useQuery({
        gameId: workspace.gameId,
        clientChanges: Array.from(editorState.changes?.client?.entries() ?? []).map(([filename, {status}]) => ({ filename, status })),
        serverChanges: Array.from(editorState.changes?.server?.entries() ?? []).map(([filename, {status}]) => ({ filename, status }))
    }, { enabled: false });


    // Open a random file to start
    useEffect(() => {
        editorStateChange({ action: "open random" });

        const observer = new MutationObserver(() => {
            if(document.documentElement.classList.contains("dark")) {
                setTheme("dark");
            } else {
                setTheme("light");
            }
        });
        observer.observe(document.documentElement, { attributes: true });
        
        setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
    }, []);

    // Call the save functions when editor state is saving
    useEffect(() => {
        if(!editorState.saving) return;
        refetch().then(response => {
            if(response.data) SaveChanges(
                editorState.changes,
                response.data,
                editorStateChange
            );
        });
    }, [editorState.saving, refetch]);

    useEffect(() => {
        if(!editorState.error) return;
        toast({
            title: "Uh oh!",
            description: editorState.error,
            variant: "destructive",
            onOpenChange: (open) => { if(!open) editorStateChange({ action: "clear" }) }
        });
    }, [editorState.error]);

    useEffect(() => {
        if(!editorState.success) return;
        toast({
            title: "Success!",
            description: editorState.success,
            className: "bg-green-300",
            onOpenChange: (open) => { if(!open) editorStateChange({ action: "clear" }) }
        });
    }, [editorState.success]);

    // Add multyx autofill and type definitions into editor
    const addMultyxLibs = (_: any, monaco: Monaco) => {
        monaco.languages.typescript.javascriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.editor.defineTheme('nightowl', nightOwl as any);
        monaco.editor.setTheme(theme === "dark" ? "nightowl" : "vs");
    }

    return (<main className="flex flex-row dark:bg-m-primary-blueshift dark:text-m-white">
        <aside className="w-64 h-[calc(100vh-56px)] p-4 border-r-2 border-slate-300">
            <div className="w-full flex flex-row justify-around align-middle">
                <Button variant="ghost" onClick={() => {}}>
                    <ArrowDownToLine />
                </Button>
                <Button variant="ghost" onClick={() => editorStateChange({ action: "save" }) as undefined}>
                    { editorState.saving ? <Loader2 className="animate-spin" /> : <Save /> }
                </Button>
                
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="ghost"><FilePlus2 /></Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-44 flex flex-col items-center gap-2 dark:bg-m-primary-blueshift dark:text-m-white">
                        <h4 className="font-bold">New File</h4>
                        <Separator className="my-2 dark:bg-m-white/20" />

                        <p className="text-sm text-muted-foreground w-full text-center">Creating file in</p>
                        <DirectoryBreadcrumb editorState={editorState} editorStateChange={editorStateChange} />

                        <Input
                            className="col-span-2 h-8 w-full"
                            onChange={e => editorStateChange({ action: "edit item create", content: e.target.value })}
                            placeholder="file_name.ts"
                        />
                        <PopoverClose
                            className="w-full rounded-md bg-slate-800 text-white py-1 flex flex-row gap-2 items-center justify-center"
                            onClick={() => editorStateChange({ action: "create", content: "file" })}
                        >
                            Create
                            <FileIcon className="w-4 h-4" fileName={editorState.itemCreateName}/>
                        </PopoverClose>
                    </PopoverContent>
                </Popover>

                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="ghost"><FolderPlus /></Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-44 flex flex-col items-center gap-2 dark:bg-m-primary-blueshift dark:text-m-white">
                        <h4 className="font-bold">New Folder</h4>
                        <Separator className="my-2 dark:bg-m-white/20" />

                        <p className="text-sm text-muted-foreground w-full text-center">Creating folder in</p>
                        <DirectoryBreadcrumb editorState={editorState} editorStateChange={editorStateChange} />

                        <Input
                            className="col-span-2 h-8 w-full"
                            onChange={e => editorStateChange({ action: "edit item create", content: e.target.value })}
                            placeholder="folder_name"
                        />
                        <PopoverClose
                            className="w-full rounded-md bg-slate-800 text-white py-1 flex flex-row gap-2 items-center justify-center"
                            onClick={() => editorStateChange({ action: "create", content: "folder" })}
                        >
                            Create
                            <Folder className="w-4 h-4" />
                        </PopoverClose>
                    </PopoverContent>
                </Popover>
            </div>
            <Separator className="mt-2 mb-4 dark:bg-m-white/20" />
            <Tabs defaultValue="server" className="w-full">
                <TabsList className="grid w-full grid-cols-2 dark:bg-m-black">
                    <TabsTrigger value="server" onClick={() => editorStateChange({ action: "change space", content: "server" }) }>Server</TabsTrigger>
                    <TabsTrigger value="client" onClick={() => editorStateChange({ action: "change space", content: "client" }) }>Client</TabsTrigger>
                </TabsList>
            </Tabs>
            <Separator className="mt-4 mb-2 dark:bg-m-white/20" />
            <ScrollArea className="h-full">
                {
                    editorState.space == 'server'
                        ? editorState.server.children.map((item, i) =>
                            <FileNode key={i} path={[]} editorStateChange={editorStateChange} node={item} />)
                        : editorState.client.children.map((item, i) =>
                            <FileNode key={i} path={[]} editorStateChange={editorStateChange} node={item} />)
                }
            </ScrollArea>
        </aside>
        <div className="h-full flex-1 p-4">
            { editorState.content !== undefined ? <Editor
                onChange={value => editorStateChange({ action: "edit", content: value })}
                className="shadow-transparent h-[calc(100vh-168px)] !z-0"
                theme={theme == "dark" ? "nightowl" : "vs"}
                language={editorState.language}
                value={editorState.content}
                onMount={addMultyxLibs}
            /> : <p>No file open!</p> }
        </div>
    </main>);
}