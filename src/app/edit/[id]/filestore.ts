export type FileStructure = {
    name: string,
    content?: string,
    changed: boolean,
    getUrl: string,
    putUrl: string
};

export type FolderStructure = {
    name: string,
    children: (FileStructure | FolderStructure)[]
}

export const isFile = (structure: FileStructure | FolderStructure): structure is FileStructure => "getUrl" in structure;

async function RetrieveFile(url: string) {
    const res = await fetch(url);
    return res.json();
}

export async function GenerateWorkspace(fileStore: {
    server: {
        gets: { file: string, url: string }[],
        puts: { file: string, url: string }[],
    },
    client: {
        gets: { file: string, url: string }[],
        puts: { file: string, url: string }[],
    }
}): Promise<{ server: FolderStructure, client: FolderStructure }> {
    const server = { name: "server", children: [] };
    const client = { name: "client", children: [] };

    const recurse = async (path: string[], getUrl: string, putUrl: string, parent: FolderStructure) => {
        const child = parent.children.find(child => child.name == path[0]);
        
        // On leaf node, retrieve file
        if(path.length == 1) {
            parent.children.push({ name: path[0]!, getUrl, putUrl });
            return;
        }

        // Child exists, recurse into child
        if(child) return recurse(path.slice(1), getUrl, putUrl, child as FolderStructure);

        // Child doesn't exist, create child and recurse
        const np = { name: path[0], children: [] } as FolderStructure;
        parent.children.push(np);
        return recurse(path.slice(1), getUrl, putUrl, np);
    };

    for(let i=0; i<fileStore.server.gets.length; i++) {
        const gets = fileStore.server.gets[i]!;
        const puts = fileStore.server.puts[i]!;

        const path = gets.file.split('/');
        await recurse(path, gets.url, puts.url, server);
    }
    
    for(let i=0; i<fileStore.client.gets.length; i++) {
        const gets = fileStore.client.gets[i]!;
        const puts = fileStore.client.puts[i]!;

        const path = gets.file.split('/');
        await recurse(path, gets.url, puts.url, client);
    }

    return { server, client };
}