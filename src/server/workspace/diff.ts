import { FileStructure, FolderStructure } from ".";

export type Change = { path: string[], content?: string, status: 'updated' | 'created' | 'deleted' };

/**
 * Type guard to determine if a node is a file.
 */
function isFile(node: FileStructure | FolderStructure): node is FileStructure {
    return (node as FileStructure).content !== undefined;
}

/**
 * Given a root folder and a full path (an array of names), this function
 * returns the parent folder for the target (i.e. the folder at path.slice(0, -1)).
 * If any folder along the path is missing or if a non‐folder is encountered,
 * null is returned.
 *
 * (Assumes that an empty path would refer to the root itself.)
 */
function getParentFolder(
    root: FolderStructure,
    path: string[]
): FolderStructure | null {
    // If the path has length 0 or 1, then the parent is the root.
    if (path.length <= 1) {
        return root;
    }
    let current: FolderStructure = root;
    // Traverse all segments except the last one.
    for (let i = 0; i < path.length - 1; i++) {
        const segment = path[i];
        const child = current.children.find((child) => child.name === segment);
        if (child && !isFile(child)) {
            current = child;
        } else {
            // The expected folder does not exist or is a file.
            return null;
        }
    }
    return current;
}

/**
 * Similar to getParentFolder(), but if any folder along the path does not exist,
 * we create it. This is used when processing "created" changes.
 */
function getOrCreateParentFolder(
    root: FolderStructure,
    path: string[]
): FolderStructure {
    // If the path has length 0 or 1, then the parent is the root.
    if (path.length <= 1) {
        return root;
    }
    let current: FolderStructure = root;
    for (const segment of path.slice(0, -1)) {
        
        let child = current.children.find((child) => child.name === segment);
        if (!child || isFile(child)) {
            // If not found or if a file exists with that name, we replace it with a folder.
            child = { name: segment, children: [] };
            // Remove any existing child with the same name.
            const existingIndex = current.children.findIndex(
                (c) => c.name === segment
            );
            if (existingIndex !== -1) {
                current.children.splice(existingIndex, 1, child);
            } else {
                current.children.push(child);
            }
        }
        current = child as FolderStructure;
    }
    return current;
}

/**
 * Applies a "deleted" change by finding the parent folder and removing the target
 * child from its children array.
 */
function applyDeletion(root: FolderStructure, change: Change): void {
    if (change.path.length === 0) return; // do not delete root
    const parent = getParentFolder(root, change.path);
    if (!parent) return;
    const targetName = change.path[change.path.length - 1];
    const idx = parent.children.findIndex((child) => child.name === targetName);
    if (idx !== -1) {
        parent.children.splice(idx, 1);
    }
}

/**
 * Applies an "updated" change by finding the file and updating its content.
 */
function applyUpdate(root: FolderStructure, change: Change): void {
    if (change.path.length === 0) return; // do not update root
    
    const parent = getParentFolder(root, change.path);
    if (!parent) return;
    const targetName = change.path.slice(-1)[0] as string;

    const target = parent.children.find((child) => child.name === targetName);
    if (target && isFile(target) && change.content !== undefined) {
        (target as FileStructure).content = change.content;
    }
}

/**
 * Applies a "created" change by ensuring the parent folder exists
 * and then adding a new node.
 *
 * If change.content is defined, a new file is created;
 * otherwise, a new folder (with empty children) is created.
 */
function applyCreation(root: FolderStructure, change: Change): void {
    if (change.path.length === 0) return; // do not create root
    const parent = getOrCreateParentFolder(root, change.path);
    const targetName = change.path.slice(-1)[0] as string;

    // Do not duplicate an existing node.
    if (parent.children.find((child) => child.name === targetName)) {
        return;
    }
    if (change.content !== undefined) {
        // Do not let user create buildspec or dockerfile
        if(parent === root && (targetName == "buildspec.yml" || targetName == "Dockerfile")) return;

        // Create a file.
        parent.children.push({ name: targetName, content: change.content });
    } else {
        // Create an empty folder.
        parent.children.push({ name: targetName, children: [] });
    }
}

/**
 * Applies an array of changes to the original FolderStructure.
 *
 * To avoid ordering issues (especially when a change replaces an entire folder
 * with a file or vice-versa), we process:
 *
 * 1. All deletions first (from the deepest paths upward).
 * 2. Then all updates.
 * 3. Finally, all creations (from the shallowest paths downward).
 *
 * This function mutates the original folder structure so that after applying
 * all changes it matches the new folder structure implied by the diff.
 */
export function StoreChanges(
    changes: Change[],
    original: FolderStructure
): void {
    // Separate the changes by status.
    const deletions = changes.filter((c) => c.status === "deleted");
    const updates = changes.filter((c) => c.status === "updated");
    const creations = changes.filter((c) => c.status === "created");

    // For deletions, process the deepest paths first.
    deletions.sort((a, b) => b.path.length - a.path.length);
    for (const change of deletions) {
        applyDeletion(original, change);
    }

    // Process updates (order is not critical here).
    for (const change of updates) {
        applyUpdate(original, change);
    }

    // For creations, process the shallowest paths first so that parent nodes exist.
    creations.sort((a, b) => a.path.length - b.path.length);
    for (const change of creations) {
        applyCreation(original, change);
    }
}