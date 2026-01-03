"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { ValueType, type Value, type Variable, type ListValue, type ParameterType, type WorkflowNode, type EditorState } from "@edit/reducer/types";
import { getVariableMetadata } from "@edit/workflow/utils";

export const MULTYX_VALUE_MIME = "application/x-multyx-value";

export type Expression = Value | Variable | ListValue;

export type DraggedExpression = {
    expr: Expression;
    mode: "copy" | "move";
    /**
     * For "move" drags originating from an existing AST node, we keep a ref to the in-memory object
     * so we can clear it on successful drop without doing a full AST path lookup.
     */
    sourceRef?: Expression;
    /**
     * Replacement to write into `sourceRef` when completing a move drag.
     */
    sourceReplacement?: Value;

    /**
     * The expected types of the SOURCE slot (used to decide which placeholder to restore on move).
     * For union slots, include all accepted types.
     */
    sourceExpectedTypes?: ParameterType[];

    /**
     * Whether the SOURCE slot requires the expression to be a variable.
     */
    sourceMustBeVariable?: boolean;

    /**
     * Whether the SOURCE slot is a spawn variable slot.
     */
    sourceIsSpawnSlot?: boolean;

    /**
     * The node ID and parameter index of the SOURCE slot (used to restore spawn variables).
     */
    sourceNodeId?: string;
    sourceParameterIndex?: number;
};

type ValueDropContextType = {
    hoveredTargetId: string | null;
    setHoveredTargetId: (id: string | null) => void;
    dragged: DraggedExpression | null;
    setDragged: (value: DraggedExpression | null) => void;
};

const ValueDropContext = createContext<ValueDropContextType | undefined>(undefined);

export function ValueDropProvider({ children }: { children: React.ReactNode }) {
    const [hoveredTargetId, setHoveredTargetId] = useState<string | null>(null);
    const [dragged, setDragged] = useState<DraggedExpression | null>(null);

    // Defensive cleanup so we don't leave stale highlights around if the drag ends outside a target.
    useEffect(() => {
        const clear = () => {
            setHoveredTargetId(null);
            setDragged(null);
        };
        window.addEventListener("dragend", clear);
        window.addEventListener("drop", clear);
        return () => {
            window.removeEventListener("dragend", clear);
            window.removeEventListener("drop", clear);
        };
    }, []);

    const value = useMemo(
        () => ({ hoveredTargetId, setHoveredTargetId, dragged, setDragged }),
        [hoveredTargetId, dragged],
    );

    return <ValueDropContext.Provider value={value}>{children}</ValueDropContext.Provider>;
}

export function useValueDrop() {
    const ctx = useContext(ValueDropContext);
    if (!ctx) throw new Error("useValueDrop must be used within a ValueDropProvider");
    return ctx;
}

export function readDraggedExpression(dataTransfer: DataTransfer | null): Expression | null {
    try {
        if (!dataTransfer) return null;
        const raw = dataTransfer.getData(MULTYX_VALUE_MIME) || dataTransfer.getData("text/plain");
        if (!raw) return null;
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== "object") return null;
        
        // Minimal structural validation.
        const anyParsed = parsed;
        if(!("nodeType" in anyParsed)) return null;
        if (anyParsed.nodeType === "value") {
            const v = parsed as Partial<Value>;
            if (!ValueType.includes(v.type!)) return null;
            if ("isLiteral" in v && typeof v.isLiteral !== "boolean") return null;
            return parsed as Value;
        }
        if (anyParsed.nodeType === "list") {
            const l = parsed as Partial<ListValue>;
            if ("isLiteral" in l && typeof l.isLiteral !== "boolean") return null;
            if (!l.itemType) return null;
            return parsed as ListValue;
        }
        if (anyParsed.nodeType === "variable") {
            const v = parsed as Partial<Variable>;
            if (typeof v.ownerNodeId !== "string") return null;
            if (typeof v.variableId !== "string") return null;
            if (typeof v.isSpawn !== "boolean") return null;
            if (typeof v.isLiteral !== "boolean") return null;
            return parsed as Variable;
        }
        return null;
    } catch {
        return null;
    }
}

export function replaceExpressionInPlace(target: Expression, next: Expression) {
    // If they are both operations of the same type, we can recursively update
    // their parameters to keep the interior object identities stable.
    if (
        target && next &&
        (target.nodeType === "value" || target.nodeType === "list") &&
        (next.nodeType === "value" || next.nodeType === "list") &&
        target.nodeType === next.nodeType &&
        !target.isLiteral && !next.isLiteral &&
        target.operation === next.operation &&
        target.parameters?.length === next.parameters?.length
    ) {
        for (let i = 0; i < target.parameters.length; i++) {
            replaceExpressionInPlace(target.parameters[i]!, next.parameters[i]!);
        }
        return;
    }

    // Otherwise, replace the shape completely but keep object identity of 'target'
    for (const key of Object.keys(target)) {
        delete (target as Record<string, unknown>)[key];
    }
    for (const [key, val] of Object.entries(next)) {
        (target as Record<string, unknown>)[key] = val;
    }
}

export function cloneExpression<T extends Expression>(expr: T): T {
    // Expressions are plain JSON structures.
    return JSON.parse(JSON.stringify(expr)) as T;
}

export function resolveExpressionType(
    expr: Expression,
    workflowHead: WorkflowNode | undefined,
    state: EditorState
): ParameterType | null {
    if (expr.nodeType === "value") return expr.type as ParameterType;
    if (expr.nodeType === "list") {
        // For list values, return the list type structure
        return { nodeType: "list", itemType: expr.itemType } as ParameterType;
    }
    const meta = getVariableMetadata(state, expr, workflowHead?.id);
    return meta?.info.type ?? null;
}