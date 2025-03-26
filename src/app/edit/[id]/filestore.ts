import { api } from "~/trpc/react";
import type { EditorState, EditorStateDispatch } from "./editor";

export type FileStructure = {
    name: string,
    content?: string,
    url?: string,
};

export type FolderStructure = {
    name: string,
    children: (FileStructure | FolderStructure)[]
}

export type FolderChanges = Map<string, { status: "created" | "updated" | "deleted", content: string }>;

export const isFile = (structure: FileStructure | FolderStructure): structure is FileStructure => "url" in structure;

/**
 * Load a file and call the dispatch function
 * @param url URL for presigned S3 GetObject command
 * @param dispatch Dispatch function for file state
 */
export async function LoadFile(url: string, dispatch: EditorStateDispatch) {
    const res = await fetch(url, {
        method: "GET"
    });

    if(!res.ok) return dispatch({ action: "error", content: "There was an issue loading this file" });
    dispatch({ action: "opened", content: await res.text() });
}

export async function SaveChanges(
    clientContent: FolderChanges,
    serverContent: FolderChanges,
    response: {
        clientSaves: { filename: string, url: string }[],
        serverSaves: { filename: string, url: string }[]
    },
    dispatch: EditorStateDispatch
) {
    if(!response?.clientSaves || !response?.serverSaves) return false;

    const saves: Promise<boolean>[] = [];
    for(const { filename, url } of response.clientSaves) {
        saves.push(fetch(url, {
            method: "PUT",
            headers: { 'Content-Type': 'text/plain' },
            body: clientContent.get(filename)?.content
        }).then(res => res.ok));
    }

    for(const { filename, url } of response.serverSaves) {
        saves.push(fetch(url, {
            method: "PUT",
            headers: { 'Content-Type': 'text/plain' },
            body: serverContent.get(filename)?.content
        }).then(res => res.ok));
    }

    const valid = (await Promise.all(saves)).every(v => v);
    if(valid) dispatch({ action: "saved" });
    else dispatch({ action: "error", content: "Unable to save your code! Please try again" });
}

export function CollectChanges(oldFolder: FolderStructure, newFolder: FolderStructure): FolderChanges {
    const collectContent = (folder: FolderStructure, path: string[] = []) => folder.children.reduce((a, c) => {
        const filepath = [...path, c.name];
        if(isFile(c)) {
            if(c.content) a.set(filepath.join("/"), c.content);
        } else {
            Array.from(collectContent(c, filepath).entries()).map(([name, content]) => a.set(name, content));
        }
        return a;
    }, new Map<string, string>());

    const oldContent = collectContent(oldFolder);
    const newContent = collectContent(newFolder);

    const changes: FolderChanges = new Map();

    for(const filename of [...oldContent.keys(), ...newContent.keys()]) {
        const old = oldContent.get(filename);
        const content = newContent.get(filename);

        if(old === undefined && content !== undefined) {
            changes.set(filename, { status: "created", content });
        } else if(content === undefined) {
            changes.set(filename, { status: "deleted", content: "" });
        } else {
            changes.set(filename, { status: "updated", content });
        }
    }
    return changes;
}

/**
 * Create FolderStructure objects for the client and the server workspace
 * @param fileStore List of all files along with the presigned S3 GetObject URLs to retrieve file contents
 * @returns FolderStructure objects for client and server workspace
 */
export async function GenerateWorkspace(fileStore: {
    server: { file: string, url: string }[],
    client: { file: string, url: string }[],
}): Promise<{ server: FolderStructure, client: FolderStructure }> {
    const server = { name: "server", children: [] };
    const client = { name: "client", children: [] };

    const recurse = async (path: string[], url: string, parent: FolderStructure) => {
        const child = parent.children.find(child => child.name == path[0]);
        
        // On leaf node, retrieve file
        if(path.length == 1) {
            parent.children.push({ name: path[0]!, url });
            return;
        }

        // Child exists, recurse into child
        if(child) return recurse(path.slice(1), url, child as FolderStructure);

        // Child doesn't exist, create child and recurse
        const np = { name: path[0], children: [] } as FolderStructure;
        parent.children.push(np);
        return recurse(path.slice(1), url, np);
    };

    for(let i=0; i<fileStore.server.length; i++) {
        const gets = fileStore.server[i]!;
        const path = gets.file.split('/');
        await recurse(path, gets.url, server);
    }
    
    for(let i=0; i<fileStore.client.length; i++) {
        const gets = fileStore.client[i]!;
        const path = gets.file.split('/');
        await recurse(path, gets.url, client);
    }

    return { server, client };
}