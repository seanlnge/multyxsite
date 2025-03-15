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

import type { Game, Workspace } from "~/server/db/schema";
import { FileStructure, FolderStructure } from "./filestore";
import { useState } from "react";
import { Input } from "~/app/components/ui/input";

export const FileIcon = (props: { fileName: string, className?: string }) => {
    const extension = props.fileName.split(".").slice(-1)[0];

    if(extension == 'js') return <JavascriptOriginal className={props.className} />
    if(extension == 'css') return <Css3Plain className={props.className} />
    if(extension == 'html') return <Html5Plain className={props.className} />
    if(extension == 'ts') return <TypescriptPlain className={props.className} />
    if(extension == 'json') return <Braces className={props.className} />
    return <FileText className={props.className} />
};

export function FileNode({ node, path, setFile, renameItem, deleteItem  }: {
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