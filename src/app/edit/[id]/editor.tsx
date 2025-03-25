"use client";

import { Folder, FilePlus2, FolderPlus, Save, ArrowDownToLine, Loader2 } from "lucide-react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/hooks/use-toast";
import { Popover, PopoverContent, PopoverTrigger, PopoverClose } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";

import Editor from '@monaco-editor/react';

import { type Dispatch, useEffect, useReducer, useState } from "react";

import { DirectoryBreadcrumb } from "./directory";
import { MultyxTypeDeclaration } from "./multyx";
import { FileIcon, FileNode } from "./filenode";
import { FileStructure, FolderStructure, isFile, LoadFile } from "./filestore";
import { ExtensionToLanguage } from "~/lib/utils";
import { stat } from "fs";

type EditorState = {
    server: FolderStructure, // all server code / urls
    client: FolderStructure, // all client code / urls
    space: "server" | "client", // which workspace we are in
    path: string[], // path to current open file
    name?: string, // name of current open file
    content?: string, // content in current open file
    language?: string, // language of current open file
    saving: boolean, // true if going through saving logic / requests
    itemCreatePath: string[], // path to create new file/folder in
};

export type EditorStateDispatch = Dispatch<Parameters<typeof editorStateDispatch>[1]>;
/**
 * Dispatch function for keeping track of the file state using useReducer 
 * @param state State of the file structure
 * @param param1 Possible actions to take in dispatch along with data for specific action to work with
 * @returns New state of file structure 
 */
function editorStateDispatch(
    state: EditorState,
    { action, path, content, dispatch }: {
        action: "open" | "opened" | "save" | "saved" | "delete" | "create" | "rename" | "change space" | "open random" | "edit item create",
        path?: string[],
        content?: string,
        dispatch?: EditorStateDispatch
    }
) {
    const { toast } = useToast();

    // Thunk reducer will ensure dispatch exists, optional is just for types
    if(!dispatch) return state;

    // Code has loaded in from S3 (called from thunk reducer callback)
    if(action == "opened") {
        state.content = content;
        return state;
    }

    // Change the path of the file/folder being created
    if(action == "edit item create" && path) {
        state.itemCreatePath = path;
        return state;
    }

    // Change the name of the file/folder being created
    if(action == "edit item create" && content) {
        state.itemCreatePath = [...state.itemCreatePath.slice(0, -1), content];
        return state;
    }

    // Creating a file/folder
    if(action == "create" && content) {
        // Ensure file is valid
        const path = state.itemCreatePath.slice(0, -1);
        const name = state.itemCreatePath.slice(-1)[0]!;
        if((state.space == "server" && (name == "buildspec.yml" || name == "Dockerfile")) || name.includes("/")) {
            toast({
                title: "Uh oh!",
                description: "Cannot create a file with that name!",
                variant: "destructive",
            });
            return state;
        }

        let parent: FolderStructure = state[state.space];
        for(const prop of path) {
            const nl: FileStructure | FolderStructure | undefined = parent.children.find(x => x.name === prop);
            if(!nl || isFile(nl)) return state;
            parent = nl;
        }
        
        if(content === "folder") parent.children.push({ name: content, children: [] });
        else parent.children.push({ name: content, content: "", url: "" });

        dispatch({ action: "open", path: [...path, content] });

        return state;
    }

    // Code has successfully saved to S3 (called from thunk reducer callback)
    if(action == "saved") {
        state.saving = false;
        return state;
    }
    
    // Changing what part of the workspace is being worked on
    if(action == "change space" && (content == "server" || content == "client")) {
        state.space = content;
        return state;
    }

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
    }

    // Save all code that has changed
    if(action == "save") {
        state.saving = true;



        return state;
    }

    // All of the code below requires working with the FileStructure of the item
    if(!path) return state;
    let parent: FolderStructure = state[state.space];
    let child: FileStructure | FolderStructure = state[state.space];
    for(const prop of path) {
        if(isFile(child)) return state;
        const nl: FileStructure | FolderStructure | undefined = child.children.find(x => x.name === prop);
        if(!nl) return state;
        
        parent = child;
        child = nl;
    }
    
    // Opening up a file
    if(action == "open" && isFile(child)) {
        state.path = path;
        state.content = undefined;

        const extension = path.slice(-1)[0]?.split(".").slice(-1)[0];
        state.language = ExtensionToLanguage(extension ?? "");

        if(child.content || !child.url) {
            state.content = child.content;
        } else {
            LoadFile(child.url, dispatch);
        }

        return state;
    }

    // Deleting a file/folder
    if(action == "delete") {
        const index = parent.children.findIndex(c => c == child);
        if(index == -1) return state;
        parent.children.splice(index, 1);

        // If deleting file that is currently opened, open another random file
        if(path.join("/") === state.path.join("/")) {
            dispatch({ action: "open random" });
        }

        return state;
    }

    // Changing the name of the file/folder
    if(action == "rename" && content) {
        child.name = content;
        return state;
    }

    toast({
        title: "Uh oh!",
        description: "There was an issue with that request",
        variant: "destructive"
    });
    return state;
}

/**
 * Create a useReducer wrapper to allow asynchronous code to run and call dispatch when finished
 * @param reducer File state dispatch function to edit the state
 * @param initialState Initial state of the file state
 * @returns useReducer wrapper
 */
function useThunkReducer(reducer: typeof editorStateDispatch, initialState: EditorState): [EditorState, EditorStateDispatch] {
    const [state, dispatch] = useReducer(reducer, initialState);

    // Attach the dispatch function to the input of itself, letting it be called by itself
    const thunkDispatch = (action: Parameters<typeof editorStateDispatch>[1]) => {
        action.dispatch = thunkDispatch;
        return dispatch(action);
    };

    return [state, thunkDispatch];
}

export function CodeEditor({ workspace }: {
    workspace: {
        server: FolderStructure,
        client: FolderStructure,
        gameId: number,
    }
}) {
    // The editor state along with a dispatch with actionable events to change editor state
    const [editorState, editorStateChange] = useThunkReducer(editorStateDispatch, {
        server: workspace.server,
        client: workspace.client,
        space: "server",
        path: [],
        language: "",
        saving: false,
        itemCreatePath: []
    });

    // Open a random file to start
    useEffect(() => editorStateChange({ action: "open random" }), []);

    // Add multyx autofill and type definitions into editor
    const addMultyxLibs = (_: any, monaco: any) => {
        monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
    }
    
    const getChildFolders = (folderPath: string[]): FolderStructure[] => {
        if(!folderPath) return [];

        let route: FileStructure | FolderStructure = editorState[editorState.space];
        const newFile: string[] = [];

        for(const property of folderPath) {
            if(isFile(route)) break;
            const nl: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nl) break;
            route = nl;
            newFile.push(route.name);
        }

        if(isFile(route)) return editorState[editorState.space].children.filter(x => !isFile(x)) as FolderStructure[];
        return route.children.filter(x => !isFile(x)) as FolderStructure[];
    }

    return (<main className="flex flex-row">
        <aside className="w-64 h-[calc(100vh-56px)] p-4 border-r-2 border-slate-300">
            <div className="w-full flex flex-row justify-around align-middle">
                <Button variant="ghost" onClick={() => {}}>
                    <ArrowDownToLine />
                </Button>
                <Button variant="ghost" onClick={editorStateChange({ action: "save" }) as undefined}>
                    { editorState.saving ? <Loader2 className="animate-spin" /> : <Save /> }
                </Button>
                
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="ghost"><FilePlus2 /></Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-44 flex flex-col items-center gap-2">
                        <h4 className="font-bold">New File</h4>
                        <Separator className="my-2" />

                        <p className="text-sm text-muted-foreground w-full text-center">Creating file in</p>
                        <DirectoryBreadcrumb
                            path={editorState.itemCreatePath}
                            editorStateChange={editorStateChange}
                            getChildFolders={getChildFolders} />

                        <Input
                            className="col-span-2 h-8 w-full"
                            value={editorState.itemCreatePath.slice(-1)[0]}
                            onChange={(e) => editorStateChange({ action: "edit item create", content: e.target.value })}
                            placeholder="file_name.ts"
                        />
                        <PopoverClose
                            className="w-full rounded-md bg-slate-800 text-white py-1 flex flex-row gap-2 items-center justify-center"
                            onClick={() => editorStateChange({ action: "create" })}
                        >
                            Create
                            <FileIcon className="w-4 h-4" fileName={editorState.itemCreatePath.slice(-1)[0]!}/>
                        </PopoverClose>
                    </PopoverContent>
                </Popover>

                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="ghost"><FolderPlus /></Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-44 flex flex-col items-center gap-2">
                        <h4 className="font-bold">New Folder</h4>
                        <Separator className="my-2" />

                        <p className="text-sm text-muted-foreground w-full text-center">Creating folder in</p>
                        <DirectoryBreadcrumb
                            path={editorState.itemCreatePath}
                            editorStateChange={editorStateChange}
                            getChildFolders={getChildFolders} />

                        <Input
                            className="col-span-2 h-8 w-full"
                            value={editorState.itemCreatePath.slice(-1)[0]}
                            onChange={e => editorStateChange({ action: "edit item create", content: e.target.value })}
                            placeholder="folder_name"
                        />
                        <PopoverClose
                            className="w-full rounded-md bg-slate-800 text-white py-1 flex flex-row gap-2 items-center justify-center"
                            onClick={() => editorStateChange({ action: "create" })}
                        >
                            Create
                            <Folder className="w-4 h-4" />
                        </PopoverClose>
                    </PopoverContent>
                </Popover>
            </div>
            <Separator className="mt-2 mb-4" />
            <Tabs defaultValue="server" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="server" onClick={() => editorStateChange({ action: "change space", content: "server" }) }>Server</TabsTrigger>
                    <TabsTrigger value="client" onClick={() => editorStateChange({ action: "change space", content: "client" }) }>Client</TabsTrigger>
                </TabsList>
            </Tabs>
            <Separator className="mt-4 mb-2" />
            <ScrollArea className="h-full">
                {
                    editorState.space == 'server'
                        ? workspace.server.children.map((item, i) =>
                            <FileNode key={i} path={[]} editorStateChange={editorStateChange} node={item} />)
                        : workspace.client.children.map((item, i) =>
                            <FileNode key={i} path={[]} editorStateChange={editorStateChange} node={item} />)
                }
            </ScrollArea>
        </aside>
        <div className="h-full flex-1 p-4">
            { editorState.content !== undefined && <Editor
                onChange={value => editorState.content = value}
                className="shadow-transparent h-[calc(100vh-168px)] !z-0"
                language={editorState.language}
                value={editorState.content}
                onMount={addMultyxLibs}
            /> }
            { editorState.content ?? <p>No file open!</p> }
        </div>
    </main>);
}