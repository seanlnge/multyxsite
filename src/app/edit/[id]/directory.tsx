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
import { FolderStructure } from "./filestore";
import { Dispatch, useState } from "react";
import type { EditorStateDispatch } from "./editor";

export function DirectoryBreadcrumb({ path, editorStateChange, getChildFolders }: {
    path: string[],
    editorStateChange: EditorStateDispatch,
    getChildFolders: (folders: string[]) => FolderStructure[]
}) {
    return (
        <Breadcrumb>
            <ScrollArea className="w-36 h-10">
                <BreadcrumbList className="text-accent-foreground text-sm font-medium flex-nowrap text-nowrap gap-1 justify-center sm:gap-1">
                    {path.map((folder, i) => [
                        <BreadcrumbSeparator key={2*i}>/</BreadcrumbSeparator>,
                        <BreadcrumbItem key={2*i+1}>
                            <DropdownMenu>
                                <DropdownMenuTrigger>
                                    {folder}
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" className="flex flex-col items-center w-min">
                                    <DropdownMenuItem
                                        className="w-full"
                                        onClick={() => editorStateChange({ action: "edit item create", path: [...folder.slice(0, i)] }) }
                                    >/</DropdownMenuItem>
                                    {getChildFolders(path.slice(0, i)).map((child, j) =>
                                        <DropdownMenuItem
                                            className="w-full"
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
                                <DropdownMenuItem className="w-full">/</DropdownMenuItem>
                                {getChildFolders(path).map((child, i) =>
                                    <DropdownMenuItem
                                        className="w-full"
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