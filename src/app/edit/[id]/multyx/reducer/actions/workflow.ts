import type { EditorState, Value, Variable, WorkflowNode, WorkflowNodeType, WorkspaceNode } from "../types";

import { addDeletion } from "../changes";
import { createWorkflowAstNode } from "../generate";
import {
    containsWorkflowNode,
    deleteAndSplice,
    detachWorkflowNode,
    findWorkflowNode,
    insertBeforeChild,
    insertBetween as insertBetweenAst,
    moveSubtree,
} from "../../workflow/ast";
import { randomUUID } from "../../utils";

type FunctionRequiredParameter = { name: string; type: Value["type"] };

function computeDescribeRequiredParameters(describeHead: WorkflowNode): FunctionRequiredParameter[] {
    const top = Array.isArray(describeHead.body) ? describeHead.body : [];
    return top
        .filter((n) => n?.type === "require")
        .map((req): FunctionRequiredParameter | null => {
            const param = req.parameters?.[0];
            if (!param) return null;
            const v = param as Partial<Variable>;
            if (v.nodeType !== "variable") return null;
            const meta = req.variables?.[v.variableId ?? ""];
            return {
                name: meta?.name ?? "param",
                type: meta?.type ?? "any",
            };
        }).filter((x): x is FunctionRequiredParameter => x !== null);
}

function computeDescribeFunctionName(describeHead: WorkflowNode): string {
    const param = describeHead.parameters?.[0];
    if (param && param.nodeType === "variable") {
        const meta = describeHead.variables?.[param.variableId];
        if (meta?.name) return meta.name;
    }
    return "Function";
}

/**
 * For a `describe` workflow head, ensure a linked Function basis node exists and matches
 * the top-level `require` nodes in the describe body.
 */
export function syncDescribeFunctionBasisNode(state: EditorState, headId: string): EditorState {
    // Back-compat wrapper; new logic supports nested describe nodes too.
    return syncDescribeFunctionBasisNodesInWorkflowHead(state, headId);
}

function requiredParamsEqual(a: FunctionRequiredParameter[] | undefined, b: FunctionRequiredParameter[] | undefined) {
    if (!a || !b) return false;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        const ai = a[i];
        const bi = b[i];
        if (!ai || !bi) return false;
        if (ai.name !== bi.name) return false;
        if (ai.type !== bi.type) return false;
    }
    return true;
}

/**
 * Ensure *all* `describe` nodes inside a workflow head have a linked Function basis node
 * that matches their top-level `require` nodes. This covers both:
 * - describe workflow heads (root), and
 * - nested describe nodes inside other workflow heads ("main head").
 */
export function syncDescribeFunctionBasisNodesInWorkflowHead(state: EditorState, headId: string): EditorState {
    const head = state.nodes[headId];
    if (!head || head.nodeType !== "workflow") return state;

    // Traverse the workflow AST rooted at this head and find all `describe` nodes.
    const describes: WorkflowNode[] = [];
    const visit = (node: WorkflowNode | undefined) => {
        if (!node) return;
        if (node.type === "describe") describes.push(node);
        const body = Array.isArray(node.body) ? node.body : [];
        for (const child of body) visit(child);
    };
    visit(head as WorkflowNode);

    if (describes.length === 0) return state;

    let nextNodes: EditorState["nodes"] | null = null;
    let didMutateHead = false;
    let didUpdateFunction = false;

    const ensureFunctionForDescribe = (describeNode: WorkflowNode) => {
        const nodesForLookup = nextNodes ?? state.nodes;
        // The describe node's spawned variable (parameter 0) owns the function id via `ownerNodeId`.
        const param0 = describeNode.parameters?.[0];
        if (!param0 || typeof param0 !== "object" || param0.nodeType !== "variable") return;
        const describeVar = param0 as Variable;

        // Ensure we have a stable function node id (stored inside the spawned variable).
        let functionId = typeof describeVar.ownerNodeId === "string" ? describeVar.ownerNodeId : "";
        if (functionId && nodesForLookup[functionId] && nodesForLookup[functionId]!.nodeType !== "function") {
            functionId = "";
        }
        if (!functionId) {
            let candidate = randomUUID();
            while (nodesForLookup[candidate] && nodesForLookup[candidate]!.nodeType !== "function") {
                candidate = randomUUID();
            }
            functionId = candidate;
            describeVar.ownerNodeId = functionId;
            didMutateHead = true;
        }

        const nextReqs = computeDescribeRequiredParameters(describeNode);
        const nextName = computeDescribeFunctionName(describeNode);

        const existing = nodesForLookup[functionId];
        const existingFn = existing && existing.nodeType === "function" ? (existing as WorkspaceNode<"function">) : null;
        const prevReqs = existingFn?.node?.requiredParameters;
        const prevName = existingFn?.node?.name;

        const reqsSame = Array.isArray(prevReqs) && requiredParamsEqual(prevReqs as FunctionRequiredParameter[], nextReqs);
        const nameSame = typeof prevName === "string" ? prevName === nextName : false;

        if (existingFn && reqsSame && nameSame) return;

        const nextFunctionNode: WorkspaceNode<"function"> = existingFn
            ? {
                ...existingFn,
                node: {
                    ...existingFn.node,
                    name: nextName,
                    requiredParameters: nextReqs,
                },
            }
            : {
                id: functionId,
                nodeType: "function",
                node: {
                    id: functionId,
                    name: nextName,
                    requiredParameters: nextReqs,
                },
            };

        if (!nextNodes) nextNodes = { ...state.nodes };
        nextNodes[functionId] = nextFunctionNode;
        didUpdateFunction = true;
    };

    describes.forEach(ensureFunctionForDescribe);

    if (!didMutateHead && !didUpdateFunction) return state;

    if (!nextNodes) nextNodes = { ...state.nodes };
    // Head AST was mutated in place; shallow-clone the head entry to trigger rerender/hash updates.
    nextNodes[headId] = { ...(head as WorkspaceNode<"workflow">) };

    return {
        ...state,
        nodes: nextNodes,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

export function createWorkflowNode(
    state: EditorState,
    nodeType: WorkflowNodeType,
    parentId?: string,
    beforeChildId?: string,
    nodeId?: string,
) {
    // If no parent is provided, create a brand new workflow head.
    if (!parentId) {
        const headId = nodeId ?? randomUUID();
        const headAst = createWorkflowAstNode(nodeType, { }, headId);
        const headNode: WorkspaceNode<"workflow"> = headAst;

        const groupId = state.activeGroup;
        const group = state.groups[groupId];
        if (!group || group.type !== "group") {
            return { ...state, error: "No workflow group selected" };
        }

        const nextHeadIds = group.headIds.includes(headId) ? group.headIds : [...group.headIds, headId];
        const nextHeadPositions = {
            ...group.headPositions,
            [headId]: group.headPositions[headId] ?? { x: 0, y: 0 },
        };

        const nextState: EditorState = {
            ...state,
            nodes: { ...state.nodes, [headId]: headNode },
            groups: { ...state.groups, [groupId]: { ...group, headIds: nextHeadIds, headPositions: nextHeadPositions } },
            currentNode: headNode,
            activeComponentId: headId,
            activeGroup: groupId,
            changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
        };
        return syncDescribeFunctionBasisNodesInWorkflowHead(nextState, headId);
    }

    const newAst = createWorkflowAstNode(nodeType, {}, nodeId);

    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );
    const containsId = (root: WorkflowNode, id: string): boolean => {
        return containsWorkflowNode(root, id);
    };

    const hintIds = [parentId, beforeChildId].filter((x): x is string => Boolean(x));
    const headNode = hintIds.map((id) => workflowHeads.find((h) => containsId(h, id))).find(Boolean) ?? undefined;
    if (!headNode) return state;

    const headAst = headNode;
    if (beforeChildId) {
        const ok = insertBetweenAst(headAst, parentId, beforeChildId, newAst);
        if (!ok) return state;
    } else {
        const ok = insertBeforeChild(headAst, parentId, newAst);
        if (!ok) return state;
    }

    const updatedNodes = { ...state.nodes, [headNode.id]: { ...headNode } };

    const next: EditorState = {
        ...state,
        nodes: updatedNodes,
        currentNode: headNode,
        activeComponentId: headNode.id,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
    return syncDescribeFunctionBasisNodesInWorkflowHead(next, headNode.id);
}

/**
 * Create a brand new workflow head and seed its position in the given group.
 * This is used for drag-dropping a template onto an empty canvas.
 */
export function createWorkflowHeadAtPosition(
    state: EditorState,
    groupId: string,
    nodeType: WorkflowNodeType,
    x: number,
    y: number,
    nodeId?: string,
) {
    const group = state.groups[groupId];
    if (!group || group.type !== "group") {
        return { ...state, error: "No workflow group selected" };
    }

    const headId = nodeId ?? randomUUID();
    if (state.nodes[headId]) {
        return { ...state, error: "Workflow head id already exists" };
    }

    const headAst = createWorkflowAstNode(nodeType, {}, headId);
    const headNode: WorkspaceNode<"workflow"> = headAst;

    const nextHeadIds = group.headIds.includes(headId) ? group.headIds : [...group.headIds, headId];
    const nextHeadPositions = {
        ...group.headPositions,
        [headId]: { x, y },
    };

    const next: EditorState = {
        ...state,
        nodes: { ...state.nodes, [headId]: headNode },
        groups: { ...state.groups, [groupId]: { ...group, headIds: nextHeadIds, headPositions: nextHeadPositions } },
        currentNode: headNode,
        activeComponentId: headId,
        activeGroup: groupId,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
    return syncDescribeFunctionBasisNodesInWorkflowHead(next, headId);
}

export function setWorkflowChild(state: EditorState, parentId: string, childId: string, beforeChildId?: string) {
    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );
    const containsId = (root: WorkflowNode, id: string): boolean => {
        return containsWorkflowNode(root, id);
    };

    const headNode = workflowHeads.find((h) => containsId(h, parentId));
    if (!headNode) return state;

    const ok = moveSubtree(headNode, childId, parentId, beforeChildId);
    if (!ok) return state;

    const next: EditorState = {
        ...state,
        nodes: { ...state.nodes, [headNode.id]: { ...headNode } },
        currentNode: headNode,
        activeComponentId: headNode.id,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
    return syncDescribeFunctionBasisNodesInWorkflowHead(next, headNode.id);
}

/**
 * Detach an AST workflow node from its parent and promote it to a new workflow head in the same group(s).
 * No-op if the target is already a workflow head (root) or cannot be found.
 */
export function detachWorkflowNodeToHead(state: EditorState, nodeId: string) {
    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );

    const headNode = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
    if (!headNode) return state;

    const loc = findWorkflowNode(headNode, nodeId);
    if (!loc) return state;
    if (!loc.parent || loc.parentIndex === null) {
        // Can't detach the root of a head; it's already a head.
        return state;
    }

    const detached = detachWorkflowNode(headNode, nodeId);
    if (!detached) return state;

    // Promote detached subtree to a new head workspace node.
    const detachedHeadId = detached.id;

    // Update groups that contain the original head.
    const nextGroups: typeof state.groups = { ...state.groups };
    for (const [groupId, group] of Object.entries(state.groups)) {
        if (!group.headIds?.includes(headNode.id)) continue;

        const headIds = group.headIds;
        if (headIds.includes(detachedHeadId)) continue;

        const parentPos = group.headPositions?.[headNode.id] ?? { x: 0, y: 0 };
        nextGroups[groupId] = {
            ...group,
            headIds: [...headIds, detachedHeadId],
            headPositions: {
                ...group.headPositions,
                [detachedHeadId]: { x: parentPos.x + 320, y: parentPos.y },
            },
        };
    }

    const next: EditorState = {
        ...state,
        groups: nextGroups,
        nodes: {
            ...state.nodes,
            // `headNode` was mutated in place; shallow-clone it to trigger a rerender/hash update.
            [headNode.id]: { ...headNode },
            [detachedHeadId]: detached,
        },
        currentNode: detached,
        activeComponentId: detachedHeadId,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
    // Sync describe nodes in both the mutated original head and the new detached head.
    const syncedOriginal = syncDescribeFunctionBasisNodesInWorkflowHead(next, headNode.id);
    return syncDescribeFunctionBasisNodesInWorkflowHead(syncedOriginal, detachedHeadId);
}

/**
 * Detach ALL children of the given workflow AST node and promote each child subtree to its own workflow head.
 * No-op if the node can't be found.
 */
export function detachWorkflowChildrenToHeads(state: EditorState, nodeId: string) {
    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );

    const headNode = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
    if (!headNode) return state;

    const loc = findWorkflowNode(headNode, nodeId);
    if (!loc) return state;

    const node = loc.node;
    const children = Array.isArray(node.body) ? node.body.splice(0, node.body.length) : [];
    if (children.length === 0) return state;

    const promotedIds: string[] = [];
    const updatedNodes = { ...state.nodes, [headNode.id]: { ...headNode } };

    // Add each detached child subtree as a new workspace workflow head.
    for (const child of children) {
        const id = child.id;
        if (updatedNodes[id]) continue; // avoid accidental overwrite
        updatedNodes[id] = child;
        promotedIds.push(id);
    }
    if (promotedIds.length === 0) return state;

    // Update groups that contain the original head.
    const nextGroups: typeof state.groups = { ...state.groups };
    for (const [groupId, group] of Object.entries(state.groups)) {
        if (!group.headIds?.includes(headNode.id)) continue;

        const headIds = group.headIds;
        const parentPos = group.headPositions?.[headNode.id] ?? { x: 0, y: 0 };

        let nextHeadIds = headIds;
        let nextHeadPositions = group.headPositions ?? {};

        promotedIds.forEach((pid, idx) => {
            if (nextHeadIds.includes(pid)) return;
            if (nextHeadIds === headIds) nextHeadIds = [...headIds];
            nextHeadIds.push(pid);

            if (nextHeadPositions === group.headPositions) nextHeadPositions = { ...group.headPositions };
            nextHeadPositions[pid] = nextHeadPositions[pid] ?? { x: parentPos.x + 320 + idx * 40, y: parentPos.y + idx * 40 };
        });

        if (nextHeadIds !== headIds || nextHeadPositions !== group.headPositions) {
            nextGroups[groupId] = { ...group, headIds: nextHeadIds, headPositions: nextHeadPositions };
        }
    }

    const next: EditorState = {
        ...state,
        groups: nextGroups,
        nodes: updatedNodes,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
    // Sync describe nodes in the mutated original head and each promoted head.
    let synced = syncDescribeFunctionBasisNodesInWorkflowHead(next, headNode.id);
    for (const pid of promotedIds) {
        synced = syncDescribeFunctionBasisNodesInWorkflowHead(synced, pid);
    }
    return synced;
}

export function deleteWorkflowNode(state: EditorState, nodeId: string) {
    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );
    const headNode = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
    if (!headNode) return state;

    // If the deleted node is the workflow HEAD/root, delete the head workspace node as well.
    if (headNode.id === nodeId) {
        const describedFunctionId =
            headNode.type === "describe" && headNode.parameters[0]?.nodeType === "variable"
                ? headNode.parameters[0]!.ownerNodeId
                : undefined;
        const updatedNodes = { ...state.nodes };
        delete updatedNodes[nodeId];
        if (describedFunctionId && updatedNodes[describedFunctionId]?.nodeType === "function") {
            delete updatedNodes[describedFunctionId];
        }

        // Track deletion for save + unsaved-changes UI.
        let updatedChangeTracker = addDeletion(state.changeTracker, nodeId);
        if (describedFunctionId) {
            updatedChangeTracker = addDeletion(updatedChangeTracker, describedFunctionId);
        }
        const updatedNodeDeletions = new Set(state.nodeDeletions);
        updatedNodeDeletions.add(nodeId);
        if (describedFunctionId) updatedNodeDeletions.add(describedFunctionId);

        // Remove this workflow head from any group tabs that reference it.
        const nextGroups: typeof state.groups = { ...state.groups };
        for (const [groupId, group] of Object.entries(state.groups)) {
            if (!group) continue;
            if (!group.headIds?.includes(nodeId)) continue;

            const nextHeadIds = group.headIds.filter((id: string) => id !== nodeId);
            const nextHeadPositions = { ...group.headPositions };
            delete nextHeadPositions[nodeId];

            nextGroups[groupId] = { ...group, headIds: nextHeadIds, headPositions: nextHeadPositions };
        }

        // Clear selection if it was pointing at the deleted head.
        const currentId = state.currentNode?.id;
        const nextCurrentNode = currentId === nodeId ? undefined : state.currentNode;
        const nextActiveComponentId = state.activeComponentId === nodeId ? undefined : state.activeComponentId;

        return {
            ...state,
            nodes: updatedNodes,
            groups: nextGroups,
            currentNode: nextCurrentNode,
            activeComponentId: nextActiveComponentId,
            changeTracker: updatedChangeTracker,
            nodeDeletions: updatedNodeDeletions,
        };
    }

    const ok = deleteAndSplice(headNode, nodeId);
    if (!ok) return state;
    const next: EditorState = {
        ...state,
        nodes: { ...state.nodes, [headNode.id]: { ...headNode } },
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
    return syncDescribeFunctionBasisNodesInWorkflowHead(next, headNode.id);
}