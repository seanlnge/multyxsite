import { FileStructure, FolderStructure } from "~/server/workspace";
import { Change } from "~/server/workspace/diff";

// Type guard to decide if a node is a FileStructure.
function isFile(node: FileStructure | FolderStructure): node is FileStructure {
    return (node as FileStructure).content !== undefined;
}
  
// The main recursive diff helper.
// It compares two nodes (which might be undefined) and returns the list of changes.
function diffNodes(
    oldNode: FileStructure | FolderStructure | undefined,
    newNode: FileStructure | FolderStructure | undefined,
    path: string[]
): Change[] {
    const changes: Change[] = [];
  
    // Node created
    if (!oldNode && newNode) {
        if (isFile(newNode)) {
            changes.push({ path, status: 'created', content: newNode.content });
        } else {
            // Folder created
            changes.push({ path, status: 'created' });
            // Optionally, list all children as created as well:
            for (const child of newNode.children) {
                changes.push(...diffNodes(undefined, child, [...path, child.name]));
            }
        }
    }
    // Node deleted
    else if (oldNode && !newNode) {
        if (isFile(oldNode)) {
            changes.push({ path, status: 'deleted' });
        } else {
            // Folder deleted
            changes.push({ path, status: 'deleted' });
            // Optionally, list all children as deleted:
            for (const child of oldNode.children) {
                changes.push(...diffNodes(child, undefined, [...path, child.name]));
            }
        }
    }
    // Both nodes exist
    else if (oldNode && newNode) {
        if (isFile(oldNode) && isFile(newNode)) {
            // Both are files: if content has changed, report an update.
            if (oldNode.content !== newNode.content) {
                changes.push({
                    path,
                    status: 'updated',
                    content: newNode.content,
                });
            }
        } else if (!isFile(oldNode) && !isFile(newNode)) {
            // Both are folders: compare their children.
            const oldMap = new Map<string, FileStructure | FolderStructure>();
            for (const child of oldNode.children) {
                oldMap.set(child.name, child);
            }
            const newMap = new Map<string, FileStructure | FolderStructure>();
            for (const child of newNode.children) {
                newMap.set(child.name, child);
            }
            // Compare every key that exists in either folder.
            const allNames = new Set([...oldMap.keys(), ...newMap.keys()]);
            for (const name of allNames) {
                changes.push(...diffNodes(oldMap.get(name), newMap.get(name), [...path, name])
            );
            }
        } else {
            // One is a file and the other a folder. We treat that as a deletion of the old node
            // and a creation of the new node.
            changes.push(...diffNodes(oldNode, undefined, path));
            changes.push(...diffNodes(undefined, newNode, path));
        }
    }
    return changes;
}
  
  // The exported function which compares two FolderStructures.
  // (Typically, oldObj and newObj represent the root folder.)
export function diffFolderStructures(
    oldFolder: FolderStructure,
    newFolder: FolderStructure
): Change[] {
    const changes: Change[] = [];
    // We assume the root folders exist and compare their children.
    const oldMap = new Map<string, FileStructure | FolderStructure>();
    for (const child of oldFolder.children) {
        oldMap.set(child.name, child);
    }
    const newMap = new Map<string, FileStructure | FolderStructure>();
    for (const child of newFolder.children) {
        newMap.set(child.name, child);
    }
    const allNames = new Set([...oldMap.keys(), ...newMap.keys()]);
    for (const name of allNames) {
        changes.push(...diffNodes(oldMap.get(name), newMap.get(name), [name]));
    }

    return changes;
}