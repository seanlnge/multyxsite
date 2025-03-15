import { FolderStructure } from ".";
import crypto from "crypto";

export type Merge<T> = T extends infer U ? { [K in keyof U]: U[K] } : never;

/**
 * Hash folder structure to determine differences
 * @param folder Folder to hash
 * @returns Hash
 */
export function HashFolderStructure(folder: FolderStructure) {
    const buffer = Buffer.from(JSON.stringify(folder));
    return crypto.hash("sha-256", buffer, "base64url");
}

export function GetProminentLanguage(folder: FolderStructure, languageMap?: Map<string, number>) {
    const atHead = !languageMap;
    if(!languageMap) languageMap = new Map();

    for(const child of folder.children) {
        if("content" in child) {
            const extension = child.name.split('.').slice(-1)[0]!;
            const currentLines = languageMap.has(extension) ? languageMap.get(extension)! : 0;
            const fileLines = child.content.split('\n').length;
            languageMap.set(extension, currentLines + fileLines);
        } else {
            GetProminentLanguage(child, languageMap);
        }
    }

    if(!atHead) return;

    let maxLanguage = '';
    let maxLines = 0;

    for(const [language, lines] of languageMap.entries()) {
        if(lines > maxLines) {
            maxLanguage = language;
            maxLines = lines;
        }
    }

    return maxLanguage;
}