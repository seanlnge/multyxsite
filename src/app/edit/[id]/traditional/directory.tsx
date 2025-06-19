"use client";

import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbList,
    BreadcrumbSeparator
} from "~/app/components/ui/breadcrumb";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { FileStructure, FolderStructure, isFile } from "./filestore";
import type { EditorState, EditorStateDispatch } from "./editor";

export function DirectoryBreadcrumb({ editorState, editorStateChange }: {
    editorState: EditorState
    editorStateChange: EditorStateDispatch,
}) {
    const path = editorState.itemCreatePath;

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

    return (
        <Breadcrumb className="dark:bg-m-primary-blueshift dark:text-m-white">
            <ScrollArea className="w-36 h-10">
                <BreadcrumbList className="text-sm font-medium flex-nowrap text-nowrap gap-1 justify-center sm:gap-1">
                    {path.map((folder, i) => [
                        <BreadcrumbSeparator key={2*i} className="font-header">/</BreadcrumbSeparator>,
                        <BreadcrumbItem key={2*i+1}>
                            <DropdownMenu>
                                <DropdownMenuTrigger>
                                    {folder}
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" className="flex flex-col items-center w-min">
                                    <DropdownMenuItem
                                        className="w-full font-header"
                                        onClick={() => editorStateChange({ action: "edit item create", path: [...path.slice(0, i)] }) }
                                    >/</DropdownMenuItem>
                                    {getChildFolders(path.slice(0, i)).map((child, j) =>
                                        <DropdownMenuItem
                                            className="w-full font-header"
                                            key={j}
                                            onClick={() => editorStateChange({ action: "edit item create", path: [...path.slice(0, i), child.name] }) }
                                        >{child.name}</DropdownMenuItem>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </BreadcrumbItem>
                    ]).flat()}
                    
                    <BreadcrumbItem>
                        <DropdownMenu>
                            <DropdownMenuTrigger className="flex items-center gap-1">/</DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="flex flex-col items-center w-min">
                                <DropdownMenuItem className="w-full font-header">/</DropdownMenuItem>
                                {getChildFolders(path).map((child, i) =>
                                    <DropdownMenuItem
                                        className="w-full font-header"
                                        key={i}
                                        onClick={() => editorStateChange({ action: "edit item create", path: [...path, child.name] }) }
                                    >{child.name}</DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </BreadcrumbItem>
                </BreadcrumbList>

                <ScrollBar orientation="horizontal" />
            </ScrollArea>
        </Breadcrumb>
    );
}