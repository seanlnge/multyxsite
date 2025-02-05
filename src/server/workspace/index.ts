import { BasicClient, BasicServer } from "./templates/basic";

export type Template = "shooter";

export function GetFromGithub(owner: string, repo: string, branch: string) {
    const url = `https://api.github.com/repos/${owner}/${repo}/tarball/${branch}`;
}

export type FileStructure = {
    name: string,
    content: string,
};
export type FolderStructure = {
    name: string,
    children: (FileStructure | FolderStructure)[]
}

export function GetClientFiles(template?: Template) {
    switch(template) {
        case "shooter": return BasicClient;
        default: return BasicClient;
    }
}

export function GetServerFiles(template?: Template) {
    switch(template) {
        case "shooter": return BasicServer;
        default: return BasicServer;
    }
}