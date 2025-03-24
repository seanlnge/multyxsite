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
import { FileStructure, FolderStructure, isFile } from "./filestore";

type FileState = {
    server: FolderStructure,
    client: FolderStructure,
    space: "server" | "client",
    path?: string[],
    name?: string,
    content?: string,
    language?: string,
    saving: boolean
};

async function loadFile(url: string, dispatch: Dispatch<Parameters<typeof fileStateDispatch>[1]>) {
    const res = await (await fetch(url)).json();
    dispatch({ action: "opened", content: res });
}

async function storeFile(changes: { url: string, code: string }[], dispatch: Dispatch<Parameters<typeof fileStateDispatch>[1]>) {
    const res = await Promise.all(changes.map(async (change) => {
        return fetch(change.url, {
            body: JSON.stringify({
                content: change.code
            })
        }).then(res => res.json());
    }));

    dispatch({ action: "saved" });
}

function fileStateDispatch(
    state: FileState,
    { action, path, content, dispatch }: {
        action: "open" | "opened" | "save" | "saved" | "delete" | "create" | "rename" | "space",
        path?: string[],
        content?: string,
        dispatch?: Dispatch<any>
    }
) {
    // Thunk reducer will ensure dispatch exists, optional is just for types
    if(!dispatch) return state;

    // Code has loaded in from S3
    if(action == "opened") {
        state.content = content;
        return state;
    }

    if(action == "saved") {
        state.saving = false;
        return state;
    }
    
    // Changing what part of the workspace is being worked on
    if(action == "space" && (content == "server" || content == "client")) {
        state.space = content;
        return state;
    }

    // Save all code that has changed
    if(action == "save") {
        state.saving = true;
        const changes = [];
        
        storeFile([], dispatch);
        return state;
    }

    // All of the code below requires working with the FileStructure of the item
    if(!path) return state;
    let route: FileStructure | FolderStructure = state[state.space];
    for(const prop of path) {
        if(isFile(route)) return state;
        const nl: FileStructure | FolderStructure | undefined = route.children.find(x => x.name === prop);
        if(!nl) return state;
        route = nl;
    }
    if(!isFile(route)) return state;
    
    // Opening up a file
    if(action == "open") {
        state.path = path;
        state.content = undefined;
        loadFile(route.getUrl, dispatch);
        
        const extension = path.slice(-1)[0]?.split(".").slice(-1)[0];
        if(extension == "html") state.language = "html";
        else if(extension == "css") state.language = "css";
        else if(extension == "py") state.language = "python";
        else if(extension == "js") state.language = "javascript";
        else if(extension == "ts") state.language = "typescript";
        else state.language = "text";
        return state;
    }

    // Changing the name of the file
    if(action == "rename" && content) {
        route.name = content;
        return state;
    }

    throw new Error("Something bad happened");
}

function useThunkReducer(reducer: typeof fileStateDispatch, initialState: FileState): [
    FileState,
    Dispatch<Parameters<typeof fileStateDispatch>[1]>
] {
    const [state, dispatch] = useReducer(reducer, initialState);

    // Attach the dispatch function to the input of itself, letting it be called by itself
    const thunkDispatch = (action: Parameters<typeof fileStateDispatch>[1]) => {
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
    const [folders, setFolders] = useState<string[]>([]);
    const [directoryReloader, forceDirectoryReload] = useState(3);
    const { toast } = useToast();

    const [fileState, fileChange] = useThunkReducer(fileStateDispatch, {
        server: workspace.server,
        client: workspace.client,
        space: "server",
        path: [],
        language: "",
        saving: false
    });

    const [createName, setCreateName] = useState<string>("");

    // Add multyx autofill and type definitions into editor
    const addMultyxLibs = (_: any, monaco: any) => {
        monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
    }

    // Do a breadth-first search for a file within the folder structure
    const openFirstFile = (folder: FolderStructure, path: string[] = []) => {
        const next: FolderStructure[] = [];
        for(const child of folder.children) {
            if(isFile(child)) {
                fileChange({ action: "open", path: [...path, child.name] });
                setFolders(path);
                return true;
            }
            next.push(child);
        }

        for(const folder of next) {
            if(openFirstFile(folder, [...path, folder.name])) return true;
        }

        return false;
    };
    
    useEffect(() => {
        openFirstFile(workspace.server);
    }, []);

    const createNewFile = () => {
        if(!folders) return "";

        let route: FolderStructure = space == 'server' ? workspace.server : workspace.client;
        const newFile: string[] = [];

        for(const property of folders) {
            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer) return;
            if("getUrl" in nextLayer) break;
            route = nextLayer as FolderStructure;
            newFile.push(route.name);
        }

        if(route === workspace.server && (fileName == "buildspec.yml" || fileName == "Dockerfile")) {
            toast({
                title: "Uh oh!",
                description: "Cannot create a file with that name!",
                variant: "destructive"
            });
            return;
        }

        route.children.push({
            name: fileName,
            content: "",
            getUrl: "",
            putUrl: ""
        });

        setOpenFile([...newFile, fileName]);
        setFileName("");
    }
    
    const createNewFolder = () => {
        if(!folders) return;

        let route: FileStructure | FolderStructure = space == 'server' ? workspace.server : workspace.client;
        const newFile: string[] = [];

        for(const property of folders) {
            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer || isFile(nextLayer)) break;
            route = nextLayer;
            newFile.push(route.name);
        }

        route.children.push({
            name: fileName,
            children: []
        });

        setFolders([...newFile, fileName]);
        setFileName("");
    }

    const deleteItem = (path: string[]) => {
        let route: FileStructure | FolderStructure = space == 'server' ? workspace.server : workspace.client;
        const newFile: string[] = [];

        for(const property of (path.slice(0, -1) ?? [])) {
            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer || isFile(nextLayer)) break;
            route = nextLayer;
            newFile.push(route.name);
        }

        const index = route.children.findIndex(file => file.name == path.slice(-1)[0]);
        route.children.splice(index, 1);

        // If deleting file we are currently editing, open random file
        if(openFile?.length == path.length && openFile?.every((x, i) => path[i] == x)) {
            openFirstFile(space == 'server' ? workspace.server : workspace.client);
        }
        
        // Force change
        forceDirectoryReload(Math.random());
    }

    
    
    const getChildFolders = (folderPath: string[]) => {
        if(!folderPath) return [];

        let route: FileStructure | FolderStructure = fileState[fileState.space];
        const newFile: string[] = [];

        for(const property of folderPath) {
            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer || isFile(nextLayer)) break;
            route = nextLayer;
            newFile.push(route.name);
        }

        return route.children.filter(x => "children" in x);
    }

    return (<main className="flex flex-row">
        <aside className="w-64 h-[calc(100vh-56px)] p-4 border-r-2 border-slate-300">
            <div className="w-full flex flex-row justify-around align-middle">
                <Button variant="ghost" onClick={() => {}}>
                    <ArrowDownToLine />
                </Button>
                <Button variant="ghost" onClick={fileChange({ action: "save" }) as undefined}>
                    { fileState.saving ? <Loader2 className="animate-spin" /> : <Save /> }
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
                            folders={folders}
                            setFolders={setFolders}
                            getChildFolders={getChildFolders}
                        />

                        <Input
                            className="col-span-2 h-8 w-full"
                            value={createName}
                            onChange={(e) => setCreateName(e.target.value)}
                            placeholder="file_name.ts"
                        />
                        <PopoverClose className="w-full rounded-md bg-slate-800 text-white py-1 flex flex-row gap-2 items-center justify-center" onClick={createNewFile}>
                            Create
                            <FileIcon className="w-4 h-4" fileName={createName}/>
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
                            folders={folders}
                            setFolders={setFolders}
                            getChildFolders={getChildFolders}
                        />

                        <Input
                            className="col-span-2 h-8 w-full"
                            value={createName}
                            onChange={(e) => setCreateName(e.target.value)}
                            placeholder="folder_name"
                        />
                        <PopoverClose className="w-full rounded-md bg-slate-800 text-white py-1 flex flex-row gap-2 items-center justify-center" onClick={createNewFolder}>
                            Create
                            <Folder className="w-4 h-4" />
                        </PopoverClose>
                    </PopoverContent>
                </Popover>
            </div>
            <Separator className="mt-2 mb-4" />
            <Tabs defaultValue="server" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="server" onClick={() => {fileChange({ action: "space", content: "server" }); openFirstFile(fileState.server)} }>Server</TabsTrigger>
                    <TabsTrigger value="client" onClick={() => {fileChange({ action: "space", content: "client" }); openFirstFile(fileState.client)} }>Client</TabsTrigger>
                </TabsList>
            </Tabs>
            <Separator className="mt-4 mb-2" />
            <ScrollArea className="h-full">
                {
                    fileState.space == 'server' && directoryReloader
                        ? workspace.server.children.map((item, i) =>
                            <FileNode key={i} path={[]} fileChange={fileChange} node={item} />)
                        : workspace.client.children.map((item, i) =>
                            <FileNode key={i} path={[]} fileChange={fileChange} node={item} />)
                }
            </ScrollArea>
        </aside>
        <div className="h-full flex-1 p-4">
            { fileState.content !== undefined && <Editor
                onChange={value => fileState.content = value}
                className="shadow-transparent h-[calc(100vh-168px)] !z-0"
                language={fileState.language}
                value={fileState.content}
                onMount={addMultyxLibs}
            /> }
            { fileState.content ?? <p>No file open!</p> }
        </div>
    </main>);
}