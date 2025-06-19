import type { EditorStateDispatch } from "./editor";

export type FileStructure = {
    name: string,
    content?: string,
    url: string,
};

export type FolderStructure = {
    name: string,
    children: (FileStructure | FolderStructure)[]
}

export type EditorChanges = {
    client: Map<string, { status: "created" | "updated" | "deleted", content: string }>,
    server: Map<string, { status: "created" | "updated" | "deleted", content: string }>,
};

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

    dispatch({ action: "opened", content: await res.text() });
}

export async function SaveChanges(
    changes: EditorChanges,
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
            body: changes.client.get(filename)?.content
        }).then(res => res.ok));
    }

    for(const { filename, url } of response.serverSaves) {
        saves.push(fetch(url, {
            method: "PUT",
            headers: { 'Content-Type': 'text/plain' },
            body: changes.server.get(filename)?.content
        }).then(res => res.ok));
    }

    const valid = (await Promise.all(saves)).every(v => v);
    if(valid) dispatch({ action: "saved" });
    else dispatch({ action: "error", content: "Unable to save your code! Please try again" });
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