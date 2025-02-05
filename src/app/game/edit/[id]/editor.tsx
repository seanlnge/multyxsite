"use client";

import { SetStateAction, useState } from "react";
import { Folder, FileText } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import type { Game, Workspace } from "~/server/db/schema";
import type { Session } from "next-auth";
import type { FileStructure, FolderStructure } from "~/server/workspace";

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
                : <FileText className="w-4 h-4" />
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
    const [code, setCode] = useState("server");
    const [openFile, setOpenFile] = useState<string[]>();

    const workspace = props.workspace;
    const user = props.user;

    const currentFileContents = () => {
        if(!openFile) return "";

        let route: FileStructure | FolderStructure = code == 'server' ? workspace.serverFiles : workspace.clientFiles;
        for(const property of openFile.slice(1)) {
            if("content" in route) return route.content;

            const nextLayer: FileStructure | FolderStructure | undefined = route.children.find(x => x.name == property);
            if(!nextLayer) return "";
            route = nextLayer;
        }
        
        if("children" in route) return "";
        return route?.content ?? "";
    };

    return (<main className="flex flex-row overflow-hidden">
        <aside className="w-64 h-screen p-4 border-r-2 border-slate-300">
            <Tabs defaultValue="server" className="w-full mb-4">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="server" onClick={() => setCode("server")}>Server</TabsTrigger>
                    <TabsTrigger value="client" onClick={() => setCode("client")}>Client</TabsTrigger>
                </TabsList>
            </Tabs>
            <ScrollArea className="h-full">
                {
                    code == 'server'
                        ? workspace.serverFiles.children.map((item, i) =>
                            <FileNode key={i} path={["server"]} setFile={setOpenFile} node={item} />)
                        : workspace.clientFiles.children.map((item, i) =>
                            <FileNode key={i} path={["client"]} setFile={setOpenFile} node={item} />)
                }
            </ScrollArea>
        </aside>
        <ScrollArea className="h-full flex-1">
            {currentFileContents()}
        </ScrollArea>
    </main>);
}