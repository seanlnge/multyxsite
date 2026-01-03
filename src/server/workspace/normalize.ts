import type { WorkspaceNode } from "./nodes";

/**
 * Normalize `workspaces.nodes` into a plain `WorkspaceNode[]`.
 *
 * Depending on how Drizzle serializes relations, `workspaces.nodes` may arrive as:
 * - `WorkspaceNode[]` (already normalized)
 * - workspace_node row objects like `{ nodeId, workspaceId, node: WorkspaceNode, createdAt, updatedAt }`
 * - tuples like `[workspaceId, nodeId, node(Json), createdAt, updatedAt]`
 */
export function normalizeWorkspaceNodes(nodes: unknown): WorkspaceNode[] {
    if (!Array.isArray(nodes)) return [];

    const out: WorkspaceNode[] = [];
    for (const entry of nodes) {
        // Tuple case: [workspaceId, nodeId, node(Json), createdAt, updatedAt]
        if (Array.isArray(entry)) {
            const maybeNode = entry[2] as unknown;
            if (maybeNode && typeof maybeNode === "object" && "nodeId" in maybeNode) {
                out.push(maybeNode as unknown as WorkspaceNode);
            }
            continue;
        }

        if (!entry || typeof entry !== "object") continue;

        // Row wrapper case: { node: WorkspaceNode, ... }
        if ("node" in entry) {
            const maybeNode = (entry as { node?: unknown }).node;
            if (maybeNode && typeof maybeNode === "object" && "nodeId" in maybeNode) {
                out.push(maybeNode as unknown as WorkspaceNode);
                continue;
            }
        }

        // Already-normalized case: WorkspaceNode
        if ("nodeId" in entry) {
            out.push(entry as WorkspaceNode);
        }
    }

    return out;
}


