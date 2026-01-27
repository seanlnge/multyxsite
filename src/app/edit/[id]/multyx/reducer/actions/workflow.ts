import type { EditorState, Value, Variable, WorkflowNode, WorkflowNodeType, WorkspaceNode, ParameterType, Parameter, ListValue } from "../types";

import { addDeletion } from "../changes";
import { createWorkflowAstNode, createSpawnVariableForParameter, createEmptyWorkflowParameters } from "../generate";
import {
    containsWorkflowNode,
    deleteSubtree,
    detachWorkflowNode,
    findWorkflowNode,
    insertBeforeChild,
    insertBetween as insertBetweenAst,
    moveSubtree,
} from "../../workflow/ast";
import { randomUUID } from "../../utils";

export function createWorkflowNode(
    state: EditorState,
    nodeType: WorkflowNodeType,
    parentId?: string,
    beforeChildId?: string,
    nodeId?: string,
    config?: { parameters?: (Value | Variable)[] },
) {
    // If no parent is provided, create a brand new workflow head.
    if (!parentId) {
        const headId = nodeId ?? randomUUID();
        const headAst = createWorkflowAstNode(nodeType, config ?? {}, headId);
        const headNode: WorkspaceNode<"workflow"> = headAst;

        const groupId = state.activeGroup;
        const group = state.groups[groupId];
        if (group?.type !== "group") {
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
        return nextState;
    }

    const newAst = createWorkflowAstNode(nodeType, config ?? {}, nodeId);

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
    return next;
}

/**
 * Create a brand new workflow head and seed its position in the given group.
 * This is used for drag-dropping an entity onto an empty canvas.
 */
export function createWorkflowHeadAtPosition(
    state: EditorState,
    groupId: string,
    nodeType: WorkflowNodeType,
    x: number,
    y: number,
    nodeId?: string,
    config?: { parameters?: (Value | Variable)[] },
) {
    const group = state.groups[groupId];
    if (group?.type !== "group") {
        return { ...state, error: "No workflow group selected" };
    }

    const headId = nodeId ?? randomUUID();
    if (state.nodes[headId]) {
        return { ...state, error: "Workflow head id already exists" };
    }

    const headAst = createWorkflowAstNode(nodeType, config ?? {}, headId);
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
    return next;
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
    return next;
}

/**
 * Detach an AST workflow node from its parent and promote it to a new workflow head in the same group(s).
 * If x and y are provided, they represent the node's old position; the new head is shifted by (100, -10).
 * No-op if the target is already a workflow head (root) or cannot be found.
 */
export function detachWorkflowNodeToHead(state: EditorState, nodeId: string, x?: number, y?: number) {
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
        const newPos = (x !== undefined && y !== undefined) 
            ? { x: x + 100, y: y - 10 }
            : { x: parentPos.x + 320, y: parentPos.y };

        nextGroups[groupId] = {
            ...group,
            headIds: [...headIds, detachedHeadId],
            headPositions: {
                ...group.headPositions,
                [detachedHeadId]: newPos,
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
    return next;
}

/**
 * Detach the given node and all subsequent siblings from their parent,
 * promoting each to its own workflow head.
 */
export function detachWorkflowSubsequentToHeads(
    state: EditorState,
    nodeId: string,
    positions?: Record<string, { x: number; y: number }>
) {
    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );

    const headNode = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
    if (!headNode) return state;

    const loc = findWorkflowNode(headNode, nodeId);
    if (!loc?.parent || loc.parentIndex === null) return state;

    // Remove the node and all subsequent siblings.
    const subsequent = loc.parent.body.splice(loc.parentIndex);
    if (subsequent.length === 0) return state;

    const promotedIds: string[] = [];
    const updatedNodes = { ...state.nodes, [headNode.id]: { ...headNode } };

    for (const node of subsequent) {
        updatedNodes[node.id] = node;
        promotedIds.push(node.id);
    }

    // Update groups that contain the original head.
    const nextGroups: typeof state.groups = { ...state.groups };
    for (const [groupId, group] of Object.entries(state.groups)) {
        if (!group.headIds?.includes(headNode.id)) continue;

        const headIds = group.headIds;
        const parentPos = group.headPositions?.[headNode.id] ?? { x: 0, y: 0 };

        let nextHeadIds = headIds;
        const nextHeadPositions = { ...(group.headPositions ?? {}) };

        promotedIds.forEach((pid, idx) => {
            if (nextHeadIds.includes(pid)) return;
            if (nextHeadIds === headIds) nextHeadIds = [...headIds];
            nextHeadIds.push(pid);

            const oldPos = positions?.[pid];
            if (oldPos) {
                nextHeadPositions[pid] = { x: oldPos.x + 100, y: oldPos.y - 10 };
            } else {
                nextHeadPositions[pid] = { 
                    x: parentPos.x + 320 + idx * 40, 
                    y: parentPos.y + idx * 40 
                };
            }
        });

        if (nextHeadIds !== headIds || nextHeadPositions !== group.headPositions) {
            nextGroups[groupId] = { ...group, headIds: nextHeadIds, headPositions: nextHeadPositions };
        }
    }

    return {
        ...state,
        groups: nextGroups,
        nodes: updatedNodes,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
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
    return next;
}

export function deleteWorkflowNode(state: EditorState, nodeId: string) {
    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );
    const headNode = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
    if (!headNode) return state;

    // If the deleted node is the workflow HEAD/root, delete the head workspace node as well.
    if (headNode.id === nodeId) {
        const updatedNodes = { ...state.nodes };
        delete updatedNodes[nodeId];

        // Track deletion for save + unsaved-changes UI.
        const updatedChangeTracker = addDeletion(state.changeTracker, nodeId);
        const updatedNodeDeletions = new Set(state.nodeDeletions);
        updatedNodeDeletions.add(nodeId);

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

    const ok = deleteSubtree(headNode, nodeId);
    if (!ok) return state;
    const next: EditorState = {
        ...state,
        nodes: { ...state.nodes, [headNode.id]: { ...headNode } },
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
    return next;
}

/**
 * Delete the given node and all subsequent siblings from their parent.
 */
export function deleteWorkflowSubsequent(state: EditorState, nodeId: string) {
    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );
    const headNode = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
    if (!headNode) return state;

    // If the node is the head, just use normal delete.
    if (headNode.id === nodeId) {
        return deleteWorkflowNode(state, nodeId);
    }

    const loc = findWorkflowNode(headNode, nodeId);
    if (!loc?.parent || loc.parentIndex === null) return state;

    // Remove the node and all subsequent siblings from the parent's body.
    loc.parent.body.splice(loc.parentIndex);

    return {
        ...state,
        nodes: { ...state.nodes, [headNode.id]: { ...headNode } },
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

export function insertWorkflowSubtree(
    state: EditorState,
    subtree: WorkflowNode,
    parentId?: string,
    beforeChildId?: string,
    x?: number,
    y?: number,
) {
    const cloned = cloneWorkflowNodeSubtree(subtree);

    if (!parentId) {
        // Create as a new workflow head
        const headId = cloned.id;
        const groupId = state.activeGroup;
        const group = state.groups[groupId];
        if (group?.type !== "group") {
            return { ...state, error: "No workflow group selected" };
        }

        const nextHeadIds = group.headIds.includes(headId) ? group.headIds : [...group.headIds, headId];
        const nextHeadPositions = {
            ...group.headPositions,
            [headId]: { x: x ?? 0, y: y ?? 0 },
        };

        return {
            ...state,
            nodes: { ...state.nodes, [headId]: cloned },
            groups: {
                ...state.groups,
                [groupId]: {
                    ...group,
                    headIds: nextHeadIds,
                    headPositions: nextHeadPositions
                }
            },
            currentNode: cloned,
            activeComponentId: headId,
            changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
        };
    }

    // Insert into existing workflow
    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );
    const headNode = workflowHeads.find((h) => containsWorkflowNode(h, parentId ?? beforeChildId ?? ""));
    if (!headNode) return state;

    if (beforeChildId) {
        const ok = insertBetweenAst(headNode, parentId, beforeChildId, cloned);
        if (!ok) return state;
    } else {
        const ok = insertBeforeChild(headNode, parentId, cloned);
        if (!ok) return state;
    }

    return {
        ...state,
        nodes: { ...state.nodes, [headNode.id]: { ...headNode } },
        currentNode: headNode,
        activeComponentId: headNode.id,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

/**
 * Deeply clone a workflow node subtree, generating new IDs for all nodes and spawned variables.
 */
function cloneWorkflowNodeSubtree(
    node: WorkflowNode,
    variableMap = new Map<string, string>(),
    nodeIdMap = new Map<string, string>()
): WorkflowNode {
    const newNodeId = randomUUID();
    nodeIdMap.set(node.id, newNodeId);
    
    const newVariables: WorkflowNode["variables"] = {};

    // 1. Map spawned variables to new IDs
    for (const [varId, varInfo] of Object.entries(node.variables)) {
        // If it's a field (e.g., "id.position"), we'll handle it when we see the base var
        if (varId.includes(".")) continue;

        const newVarId = randomUUID();
        variableMap.set(varId, newVarId);
        newVariables[newVarId] = { ...varInfo };

        // Handle common fields (entity.position, player.cameraPosition etc)
        for (const [otherVarId, otherVarInfo] of Object.entries(node.variables)) {
            if (otherVarId.startsWith(`${varId}.`)) {
                const suffix = otherVarId.slice(varId.length);
                const newFieldId = newVarId + suffix;
                variableMap.set(otherVarId, newFieldId);
                newVariables[newFieldId] = { ...otherVarInfo };
            }
        }
    }

    // 3. Clone body first so we can map all node IDs in the subtree before processing parameters
    // Wait, no. Parameters are on this node. They might refer to variables from this node OR children (rare for workflow but possible).
    // Actually, parameters usually refer to variables from ANCESTORS.
    // So if we process top-down, nodeIdMap will have ancestors.
    
    const newBody = node.body.map((child) => cloneWorkflowNodeSubtree(child, variableMap, nodeIdMap));

    // 2. Remap schema item IDs if they exist
    const newSchema = node.schema?.map(item => ({
        ...item,
        id: randomUUID()
    }));

    // 3. Clone parameters and remap variables
    const remapParameter = (param: Parameter): Parameter => {
        if (param.nodeType === "variable") {
            const v = param;
            let newVarId = variableMap.get(v.variableId);
            
            if (!newVarId && v.variableId.includes(".")) {
                const parts = v.variableId.split(".");
                const rootId = parts[0]!;
                const newRootId = variableMap.get(rootId);
                if (newRootId) {
                    newVarId = [newRootId, ...parts.slice(1)].join(".");
                }
            }
            
            newVarId = newVarId ?? v.variableId;
            const newOwnerId = nodeIdMap.get(v.ownerNodeId) ?? v.ownerNodeId;
            return {
                ...v,
                ownerNodeId: newOwnerId,
                variableId: newVarId,
            } satisfies Variable;
        }

        if (param.nodeType === "value") {
            if (param.isLiteral) return { ...param };
            return {
                ...param,
                parameters: param.parameters.map(remapParameter),
            } as Value;
        }

        if (param.nodeType === "list") {
            if (param.isLiteral) {
                return {
                    ...param,
                    values: param.values.map(remapParameter),
                } as ListValue;
            } else {
                return {
                    ...param,
                    parameters: param.parameters.map(remapParameter),
                } as ListValue;
            }
        }

        return param;
    };

    const newParameters = node.parameters.map(remapParameter);

    return {
        ...node,
        id: newNodeId,
        variables: newVariables,
        parameters: newParameters,
        body: newBody,
        schema: newSchema,
    };
}

export function copyWorkflowNodeToHead(state: EditorState, nodeId: string, x: number, y: number) {
    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );
    const headNode = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
    if (!headNode) return state;

    const loc = findWorkflowNode(headNode, nodeId);
    if (!loc) return state;

    const cloned = cloneWorkflowNodeSubtree(loc.node);
    const groupId = state.activeGroup;
    const group = state.groups[groupId];
    if (group?.type !== "group") return state;

    const nextHeadIds = [...group.headIds, cloned.id];
    const nextHeadPositions = {
        ...group.headPositions,
        [cloned.id]: { x: x + 100, y: y + 10 },
    };

    return {
        ...state,
        nodes: { ...state.nodes, [cloned.id]: cloned },
        groups: {
            ...state.groups,
            [groupId]: { ...group, headIds: nextHeadIds, headPositions: nextHeadPositions },
        },
        currentNode: cloned,
        activeComponentId: cloned.id,
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

export function updateVariable(
    state: EditorState,
    containerId: string,
    ownerNodeId: string,
    variableId: string,
    update: { name?: string; type?: ParameterType },
) {
    const head = state.nodes[containerId];
    if (head?.nodeType !== "workflow") return state;

    const loc = findWorkflowNode(head, ownerNodeId);
    if (!loc) return state;

    const currentVariables = loc.node.variables;
    const variable = currentVariables[variableId];
    if (!variable) return state;

    const nextVariables = { ...currentVariables };
    const nextBase = { ...variable };

    if (update.name !== undefined) {
        nextBase.name = update.name;

        // Also update any fields if this is a root variable
        if (!variableId.includes(".")) {
            for (const [vId, vInfo] of Object.entries(currentVariables)) {
                if (vId.startsWith(`${variableId}.`)) {
                    const fieldSuffix = vId.slice(variableId.length);
                    // fieldSuffix is something like ".position" or ".cameraPosition"
                    nextVariables[vId] = { ...vInfo, name: update.name + fieldSuffix };
                }
            }
        }
    }
    if (update.type !== undefined) nextBase.type = update.type;

    nextVariables[variableId] = nextBase;
    loc.node.variables = nextVariables;

    return {
        ...state,
        nodes: { ...state.nodes, [head.id]: { ...head } },
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

export function restoreSpawnVariable(state: EditorState, nodeId: string, parameterIndex: number) {
    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );
    
    // Find the head node that contains the target node
    const headNode = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
    if (!headNode) return state;

    // Find the actual node within the workflow head
    const loc = findWorkflowNode(headNode, nodeId);
    if (!loc) return state;

    const node = loc.node;
    
    // Create the new spawn variable (this also updates node.variables in-place)
    const newSpawn = createSpawnVariableForParameter(node, parameterIndex);
    if (!newSpawn) return state;

    // Update the parameter
    node.parameters[parameterIndex] = newSpawn;

    return {
        ...state,
        nodes: { ...state.nodes, [headNode.id]: { ...headNode } },
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}

export function clearWorkflowNodeParameters(state: EditorState, nodeId: string) {
    const workflowHeads = Object.values(state.nodes).filter(
        (n): n is WorkspaceNode<"workflow"> => n.nodeType === "workflow",
    );

    const headNode = workflowHeads.find((h) => containsWorkflowNode(h, nodeId));
    if (!headNode) return state;

    const loc = findWorkflowNode(headNode, nodeId);
    if (!loc) return state;

    const node = loc.node;
    node.parameters = createEmptyWorkflowParameters(node);

    return {
        ...state,
        nodes: { ...state.nodes, [headNode.id]: { ...headNode } },
        changeTracker: { ...state.changeTracker, hasUnsavedChanges: true },
    };
}
