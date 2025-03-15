"use client";

import {
    Folder,
    FilePlus2,
    FolderPlus,
    Save,
    ArrowDownToLine,
    Loader2,
} from "lucide-react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopoverClose
} from "@/components/ui/popover";

import { useEffect, useState } from "react";
import { api } from "~/trpc/react"; 
import Editor from '@monaco-editor/react';
import { diffFolderStructures } from "./changes";
import { Input } from "~/app/components/ui/input";
import { DirectoryBreadcrumb } from "./directory";
import { MultyxTypeDeclaration } from "./multyx";
import { FileIcon, FileNode } from "./filenode";

import { FileStructure, FolderStructure } from "./filestore";

export function CodeEditor({ workspace }: {
    workspace: {
        server: FolderStructure,
        client: FolderStructure
    }
}) {
    const [space, setSpace] = useState("server");
    const [openFile, setOpenFile] = useState<string[]>();
    const [saving, setSaving] = useState(false);
    const [fileName, setFileName] = useState("");
    const [folders, setFolders] = useState<string[]>([]);
    const [directoryReloader, forceDirectoryReload] = useState(3);

    const { toast } = useToast();

    // Add multyx autofill and type definitions into editor
    const addMultyxLibs = (_: any, monaco: any) => {
        monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
    }

    const openFirstFile = (folder: FolderStructure, path: string[] = []) => {
        const next: FolderStructure[] = [];
        for(const child of folder.children) {
            if("content" in child) {
                setOpenFile([...path, child.name]);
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
        previousClient = JSON.parse(JSON.stringify(workspace.client));
        previousServer = JSON.parse(JSON.stringify(workspace.server));
        openFirstFile(workspace.server);
    }, []);

    const { mutate: saveCode } = api.workspace.save.useMutation({
        onSuccess: () => {
            setSaving(false);
            previousClient = JSON.parse(JSON.stringify(workspace.client));
            previousServer = JSON.parse(JSON.stringify(workspace.server));
            toast({
                className: "bg-green-200",
                title: "Saved!",
                description: "Your code was successfully saved",
            });
        },
        onError: () => {
            setSaving(false);
            toast({
                title: "Uh oh!",
                description: "Could not save your code. Please try again",
                action: <ToastAction altText="okay">Okay</ToastAction>,
                variant: "destructive"
            });
        }
    });

    const currentFileContents = (file: string[] | undefined) => {
        if(!file) return "";

        let route: FileStructure | FolderStructure = space == 'server' ? workspace.server : workspace.client;
        for(const property of file) {
            if("content" in route) return route.content;

            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer) return "";
            route = nextLayer;
        }
        
        if("children" in route) return "";
        return route?.content ?? "";
    };

    const currentFileLanguage = (file: string[] | undefined) => {
        if(!file) return "text";
        const extension = file.slice(-1)[0]?.split(".").slice(-1)[0];
        
        if(extension == "js") return "javascript";
        if(extension == "ts") return "typescript";

        return extension;
    }

    const codeChanged = (value: string | undefined) => {
        if(!openFile) return "";

        let route: FileStructure | FolderStructure = space == 'server' ? workspace.server : workspace.client;
        for(const property of openFile) {
            if("content" in route) return route.content;

            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer) return "";
            route = nextLayer;
        }
        
        if("children" in route) return "";
        route["content"] = value ?? "";
    }

    const save = () => {
        console.log(previousClient, previousServer);
        if(!previousClient || !previousServer) return;

        const clientChanges = diffFolderStructures(previousClient, workspace.client);
        const serverChanges = diffFolderStructures(previousServer, workspace.server);

        setSaving(true);
        saveCode({ gameId: workspace.gameId, clientChanges, serverChanges });
    }

    const createNewFile = () => {
        if(!folders) return "";

        let route: FileStructure | FolderStructure = space == 'server' ? workspace.server : workspace.client;
        const newFile: string[] = [];

        for(const property of folders) {
            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer) return;
            if("content" in nextLayer) break;
            route = nextLayer;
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
            content: ""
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
            if(!nextLayer) return;
            if("content" in nextLayer) break;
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
            if(!nextLayer) return;
            if("content" in nextLayer) break;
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

    const renameItem = (path: string[], newName: string) => {
        let route: FileStructure | FolderStructure = space == 'server' ? workspace.server : workspace.client;
        const newFile: string[] = [];

        for(const property of (path.slice(0, -1) ?? [])) {
            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer) return;
            if("content" in nextLayer) break;
            route = nextLayer;
            newFile.push(route.name);
        }

        const item = route.children.find(file => file.name == path.slice(-1)[0]);
        if(!item) return;
        
        item.name = newName;
        if(path.length == openFile?.length && path.every((prop, i) => prop == openFile?.[i])) {
            openFile[openFile.length-1] = newName;
        }

        // Make sidebar relaod
        forceDirectoryReload(Math.random());
    }
    
    const getChildFolders = (folderPath: string[]) => {
        if(!folderPath) return [];

        let route: FileStructure | FolderStructure = space == 'server' ? workspace.server : workspace.client;
        const newFile: string[] = [];

        for(const property of folderPath) {
            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer) return [];
            if("content" in nextLayer) break;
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
                <Button variant="ghost" onClick={save}>
                    { saving ? <Loader2 className="animate-spin" /> : <Save /> }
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
                            value={fileName}
                            onChange={(e) => setFileName(e.target.value)}
                            placeholder="file_name.ts"
                        />
                        <PopoverClose className="w-full rounded-md bg-slate-800 text-white py-1 flex flex-row gap-2 items-center justify-center" onClick={createNewFile}>
                            Create
                            <FileIcon className="w-4 h-4" fileName={fileName}/>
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
                            value={fileName}
                            onChange={(e) => setFileName(e.target.value)}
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
                    <TabsTrigger value="server" onClick={() => { setSpace("server"); openFirstFile(workspace.server) } }>Server</TabsTrigger>
                    <TabsTrigger value="client" onClick={() => { setSpace("client"); openFirstFile(workspace.client) } }>Client</TabsTrigger>
                </TabsList>
            </Tabs>
            <Separator className="mt-4 mb-2" />
            <ScrollArea className="h-full">
                {
                    space == 'server' && directoryReloader
                        ? workspace.server.children.map((item, i) =>
                            <FileNode key={i} path={[]} setFile={setOpenFile} node={item} renameItem={renameItem} deleteItem={deleteItem} />)
                        : workspace.client.children.map((item, i) =>
                            <FileNode key={i} path={[]} setFile={setOpenFile} node={item} renameItem={renameItem} deleteItem={deleteItem} />)
                }
            </ScrollArea>
        </aside>
        <div className="h-full flex-1 p-4">
            { !!openFile && <Editor
                onChange={codeChanged}
                className="shadow-transparent h-[calc(100vh-168px)] !z-0"
                language={currentFileLanguage(openFile)}
                value={currentFileContents(openFile)}
                onMount={addMultyxLibs}
            /> }
            { !!openFile || <p>No file open!</p> }
        </div>
    </main>);
}