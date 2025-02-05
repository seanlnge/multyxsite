"use client";

import { Folder, FileText } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "~/app/components/ui/tabs";

import {
    JavascriptOriginal,
    TypescriptPlain,
    Html5Plain,
    Css3Plain,
} from 'devicons-react';

import type { Workspace } from "~/server/db/schema";
import type { Session } from "next-auth";
import type { FileStructure, FolderStructure } from "~/server/workspace";

import { useState } from "react";
import Editor from '@monaco-editor/react';

const FileIcon = (props: { fileName: string, className: string }) => {
    const extension = props.fileName.split(".").slice(-1)[0];
    
    if(extension == 'js') return <JavascriptOriginal className={props.className} />
    if(extension == 'css') return <Css3Plain className={props.className} />
    if(extension == 'html') return <Html5Plain className={props.className} />
    if(extension == 'ts') return <TypescriptPlain className={props.className} />
    return <FileText className={props.className} />
};
function FileNode({ node, path, setFile }: { node: FileStructure | FolderStructure, path: string[], setFile: ReturnType<typeof useState<string[]>>[1] }) {
    const [open, setOpen] = useState(false);
    const folder = "children" in node;

    return (
        <div className="pl-2">
        <Button
            variant="ghost"
            className="flex items-center w-full justify-start text-left gap-2"
            onClick={() => {
                if(folder) return setOpen(!open);
                return setFile([...path, node.name]);
            }}
        >
            {folder
                ? <Folder className="w-4 h-4" />
                : <FileIcon fileName={node.name} className="w-4 h-4" />
            }
            {node.name}
        </Button>
        {open && folder && (
            <div className="pl-4">
                {node.children.map((child, index: number) => (
                    <FileNode
                        key={index}
                        node={child}
                        path={[...path, node.name]}
                        setFile={setFile}
                    />
                ))}
            </div>
        )}
        </div>
    );
}

export function CodeEditor(props: { workspace: Workspace, user: Session['user'] }) {
    const [space, setSpace] = useState("server");
    const [openFile, setOpenFile] = useState<string[]>();

    const workspace = props.workspace;

    const currentFileContents = (file: string[] | undefined) => {
        if(!file) return "";

        let route: FileStructure | FolderStructure = space == 'server' ? workspace.serverFiles : workspace.clientFiles;
        for(const property of file.slice(1)) {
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
        for(const property of openFile.slice(1)) {
            if("content" in route) return route.content;

            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer) return "";
            route = nextLayer;
        }
        
        if("children" in route) return "";
        route["content"] = value ?? "";
    }

    return (<main className="flex flex-row">
        <aside className="w-64 h-[calc(100vh-56px)] p-4 border-r-2 border-slate-300">
            <Tabs defaultValue="server" className="w-full mb-4">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="server" onClick={() => { setSpace("server"); setOpenFile(undefined) } }>Server</TabsTrigger>
                    <TabsTrigger value="client" onClick={() => { setSpace("client"); setOpenFile(undefined) } }>Client</TabsTrigger>
                </TabsList>
            </Tabs>
            <ScrollArea className="h-full">
                {
                    space == 'server'
                        ? workspace.serverFiles.children.map((item, i) =>
                            <FileNode key={i} path={["server"]} setFile={setOpenFile} node={item} />)
                        : workspace.clientFiles.children.map((item, i) =>
                            <FileNode key={i} path={["client"]} setFile={setOpenFile} node={item} />)
                }
            </ScrollArea>
        </aside>
        <div className="h-full flex-1 p-4">
            { !!openFile && <Editor onChange={codeChanged} className="shadow-transparent h-[calc(100vh-168px)] !z-0" language={currentFileLanguage(openFile)} value={currentFileContents(openFile)} /> }
            { !!openFile || <p>No file open!</p> }
        </div>
    </main>);
}