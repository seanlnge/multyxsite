import { FolderStructure } from ".";
import crypto from "crypto";

/**
 * Hash folder structure to determine differences
 * @param folder Folder to hash
 * @returns Hash
 */
export function HashFolderStructure(folder: FolderStructure) {
    const buffer = Buffer.from(JSON.stringify(folder));
    return crypto.hash("sha-256", buffer, "base64url");
}