import { BasicClient, BasicServer } from "./templates/basic";
import { ShooterClient, ShooterServer } from "./templates/shooter";
import { StoreChanges } from "./diff";

export type Template = "shooter";

export type FileStructure = {
    name: string,
    content: string,
};
export type FolderStructure = {
    name: string,
    children: (FileStructure | FolderStructure)[]
}

function GetFromGithub(owner: string, repo: string, branch: string) {
    const url = `https://api.github.com/repos/${owner}/${repo}/tarball/${branch}`;
}

function GetClientFiles(template?: Template) {
    switch(template) {
        case "shooter": return ShooterClient;
        default: return BasicClient;
    }
}

function GetServerFiles(template?: Template) {
    switch(template) {
        case "shooter": return ShooterServer;
        default: return BasicServer;
    }
}

function StoreFilesAsJSON(files: FolderStructure) {
    const objSet = new Set();
    const verifyValid = (files: FolderStructure | FileStructure): boolean => {
        // Prevent against circular refs
        if(objSet.has(files)) return false;
        objSet.add(files);

        // Ensure `files` is either { name: string, children: [] } or { name: string, content: string }
        if(Object.keys(files).length !== 2) return false;
        if(typeof files.name !== "string") return false;
        if("content" in files) return typeof files.content !== "string";
        if(!("children" in files) || !Array.isArray(files.children)) return false;

        // If folder, ensure all children are valid
        return files.children.every(x => verifyValid(x));
    }

    if(!verifyValid(files)) return null;
    return JSON.stringify(files);
}

export {
    GetFromGithub,
    GetClientFiles,
    GetServerFiles,
    StoreFilesAsJSON,
    StoreChanges
}