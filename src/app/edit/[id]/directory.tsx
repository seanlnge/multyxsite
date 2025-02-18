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

import type { FolderStructure } from "~/server/workspace";

export function DirectoryBreadcrumb({ folders, setFolders, getChildFolders }: {
    setFolders: any,
    folders: string[],
    getChildFolders: (folders: string[]) => FolderStructure[]
}) {
    return (
        <Breadcrumb>
            <ScrollArea className="w-36 h-10">
                <BreadcrumbList className="text-accent-foreground text-sm font-medium flex-nowrap text-nowrap gap-1 justify-center sm:gap-1">
                    {folders.map((folder, i) => [
                        <BreadcrumbSeparator key={2*i}>/</BreadcrumbSeparator>,
                        <BreadcrumbItem key={2*i+1}>
                            <DropdownMenu>
                                <DropdownMenuTrigger>
                                    {folder}
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" className="flex flex-col items-center w-min">
                                    <DropdownMenuItem className="w-full" onClick={() => setFolders([...folder.slice(0, i)])}>/</DropdownMenuItem>
                                    {getChildFolders(folders.slice(0, i)).map((child, j) =>
                                        <DropdownMenuItem
                                            className="w-full"
                                            key={j}
                                            onClick={() => setFolders([...folders.slice(0, i), child.name])}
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
                                {getChildFolders(folders).map((child, i) =>
                                    <DropdownMenuItem
                                        className="w-full"
                                        key={i}
                                        onClick={() => setFolders([...folders, child.name])}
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