"use client";

import {
    Folder,
    FileText,
    FilePlus2,
    FolderPlus,
    Save,
    ArrowDownToLine,
    EllipsisVertical,
    Loader2,
    FolderOpen,
    Braces
} from "lucide-react";

import {
    JavascriptOriginal,
    TypescriptPlain,
    Html5Plain,
    Css3Plain,
} from 'devicons-react';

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

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSub,
    DropdownMenuSubTrigger, 
    DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";

import type { Space, Workspace } from "~/server/db/schema";
import type { FileStructure, FolderStructure } from "~/server/workspace";

import { useEffect, useState } from "react";
import { api } from "~/trpc/react"; 
import Editor from '@monaco-editor/react';
import { diffFolderStructures } from "./changes";
import { Input } from "~/app/components/ui/input";
import { DirectoryBreadcrumb } from "./directory";
import Error500 from "~/app/pages/500";
import { MultyxTypeDeclaration } from "./multyx";

const FileIcon = (props: { fileName: string, className?: string }) => {
    const extension = props.fileName.split(".").slice(-1)[0];

    if(extension == 'js') return <JavascriptOriginal className={props.className} />
    if(extension == 'css') return <Css3Plain className={props.className} />
    if(extension == 'html') return <Html5Plain className={props.className} />
    if(extension == 'ts') return <TypescriptPlain className={props.className} />
    if(extension == 'json') return <Braces className={props.className} />
    return <FileText className={props.className} />
};
function FileNode({ node, path, setFile, renameItem, deleteItem  }: {
    node: FileStructure | FolderStructure,
    path: string[],
    setFile: ReturnType<typeof useState<string[]>>[1],
    renameItem: (path: string[], name: string) => void,
    deleteItem: (path: string[]) => void
}) {
    const [open, setOpen] = useState(false);
    const [rename, setRename] = useState("");
    const folder = "children" in node;

    return (
        <div className="pl-2">
            <div className="flex items-center">
                <Button
                    variant="ghost"
                    className="flex items-center w-full justify-between text-left gap-2 flex-1"
                    onClick={() => {
                        if(folder) return setOpen(!open);
                        return setFile([...path, node.name]);
                    }}
                >
                    {folder
                        ? open ? <FolderOpen className="w-4 h-4" /> : <Folder className="w-4 h-4" />
                        : <FileIcon fileName={node.name} className="w-4 h-4" />
                    }
                    <span className="flex-1">{node.name}</span>
                </Button>
                
                <DropdownMenu>
                    <DropdownMenuTrigger asChild className="w-4">
                        <EllipsisVertical color="#ccc"/>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-36">
                        <DropdownMenuLabel>{node.name}</DropdownMenuLabel>
                        <DropdownMenuSeparator />  
                        <DropdownMenuSub>
                            <DropdownMenuSubTrigger>
                                Rename
                            </DropdownMenuSubTrigger>
                            <DropdownMenuSubContent className="w-64 flex flex-row items-center justify-around p-4 gap-2">
                                <Input
                                    id="width"
                                    value={rename}
                                    onChange={e => setRename(e.target.value)}
                                    className="col-span-2 h-8 flex-1"
                                />
                                <DropdownMenuItem asChild>
                                    <Button onClick={() => renameItem([...path, node.name], rename)}>Rename</Button>
                                </DropdownMenuItem>
                            </DropdownMenuSubContent>
                        </DropdownMenuSub>
                        <DropdownMenuItem onClick={() => deleteItem([...path, node.name])} className="text-red-500">
                            Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            {open && folder && (
                <div className="pl-4">
                    {node.children.map((child, index: number) => (
                        <FileNode
                            key={index}
                            node={child}
                            path={[...path, node.name]}
                            setFile={setFile}
                            deleteItem={deleteItem}
                            renameItem={renameItem}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

let previousClientFiles: Workspace['clientFiles'];
let previousServerFiles: Workspace['serverFiles'];

export function CodeEditor(props: { space: Space }) {
    const [space, setSpace] = useState("server");
    const [openFile, setOpenFile] = useState<string[]>();
    const [saving, setSaving] = useState(false);
    const [fileName, setFileName] = useState("");
    const [folders, setFolders] = useState<string[]>([]);
    const [directoryReloader, forceDirectoryReload] = useState(3);

    const { toast } = useToast();

    const workspace = props.space.workspace;
    if(!workspace) return Error500({
        message: "Could not load workspace",
        redirect: "/profile"
    });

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
        previousClientFiles = JSON.parse(JSON.stringify(workspace.clientFiles));
        previousServerFiles = JSON.parse(JSON.stringify(workspace.serverFiles));
        openFirstFile(workspace.serverFiles);
    }, []);

    const { mutate: saveCode } = api.workspace.save.useMutation({
        onSuccess: () => {
            setSaving(false);
            previousClientFiles = JSON.parse(JSON.stringify(workspace.clientFiles));
            previousServerFiles = JSON.parse(JSON.stringify(workspace.serverFiles));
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

        let route: FileStructure | FolderStructure = space == 'server' ? workspace.serverFiles : workspace.clientFiles;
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

        let route: FileStructure | FolderStructure = space == 'server' ? workspace.serverFiles : workspace.clientFiles;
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
        console.log(previousClientFiles, previousServerFiles);
        if(!previousClientFiles || !previousServerFiles) return;

        const clientChanges = diffFolderStructures(previousClientFiles, workspace.clientFiles);
        const serverChanges = diffFolderStructures(previousServerFiles, workspace.serverFiles);

        setSaving(true);
        saveCode({ spaceId: workspace.spaceId, clientChanges, serverChanges });
    }

    const createNewFile = () => {
        if(!folders) return "";

        let route: FileStructure | FolderStructure = space == 'server' ? workspace.serverFiles : workspace.clientFiles;
        const newFile: string[] = [];

        for(const property of folders) {
            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer) return;
            if("content" in nextLayer) break;
            route = nextLayer;
            newFile.push(route.name);
        }

        if(route === workspace.serverFiles && (fileName == "buildspec.yml" || fileName == "Dockerfile")) {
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

        let route: FileStructure | FolderStructure = space == 'server' ? workspace.serverFiles : workspace.clientFiles;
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
        let route: FileStructure | FolderStructure = space == 'server' ? workspace.serverFiles : workspace.clientFiles;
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
            openFirstFile(space == 'server' ? workspace.serverFiles : workspace.clientFiles);
        }
        
        // Force change
        forceDirectoryReload(Math.random());
    }

    const renameItem = (path: string[], newName: string) => {
        let route: FileStructure | FolderStructure = space == 'server' ? workspace.serverFiles : workspace.clientFiles;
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

        let route: FileStructure | FolderStructure = space == 'server' ? workspace.serverFiles : workspace.clientFiles;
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
                    <TabsTrigger value="server" onClick={() => { setSpace("server"); openFirstFile(workspace.serverFiles) } }>Server</TabsTrigger>
                    <TabsTrigger value="client" onClick={() => { setSpace("client"); openFirstFile(workspace.clientFiles) } }>Client</TabsTrigger>
                </TabsList>
            </Tabs>
            <Separator className="mt-4 mb-2" />
            <ScrollArea className="h-full">
                {
                    space == 'server' && directoryReloader
                        ? workspace.serverFiles.children.map((item, i) =>
                            <FileNode key={i} path={[]} setFile={setOpenFile} node={item} renameItem={renameItem} deleteItem={deleteItem} />)
                        : workspace.clientFiles.children.map((item, i) =>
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