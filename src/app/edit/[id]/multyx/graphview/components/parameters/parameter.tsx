import { ValueParameterInfo, WorkflowNode, type Value, type Variable } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";
import { randomUUID } from "@edit/utils";
import { createContext, useContext, useMemo, useRef } from "react";

import { StringValueComponent, StringOperationList } from "./strings";
import { NumberValueComponent, NumberOperationList } from "./numbers";
import { BooleanValueComponent, BooleanOperationList } from "./booleans";
import { PlayerValueComponent } from "./player";
import { AgentValueComponent } from "./agent";
import { TeamValueComponent } from "./team";
import { ObjectValueComponent } from "./object";
import { FunctionValueComponent } from "./function";
import { ValueOwnerProvider, useValueOwnerNodeId } from "./valueowner";
import { VariableComponent } from "./variable";
import { containsWorkflowNode, findWorkflowNode } from "@edit/workflow/ast";
import {
    MULTYX_VALUE_MIME,
    cloneExpression,
    readDraggedExpression,
    replaceExpressionInPlace,
    resolveExpressionType,
    type DraggedExpression,
    type Expression,
    useValueDrop,
} from "./valuedrop";

const HostWorkflowNodeIdContext = createContext<string | undefined>(undefined);
function useHostWorkflowNodeId() {
    return useContext(HostWorkflowNodeIdContext);
}

export function ParameterComponent(props: {
    value?: Value | Variable;
    inUse?: boolean;
    ownerNodeId?: string;
    types: Value["type"][];
    mustBeVariable?: boolean;
    hostWorkflowNodeId?: string;
}) {
    const { value, inUse, ownerNodeId, types } = props;
    const mustBeVariable = Boolean(props.mustBeVariable);
    if (!value) return null;

    const { state, editor } = useEditor();

    const { hoveredTargetId, setHoveredTargetId, dragged, setDragged } = useValueDrop();
    const ownerFromCtx = useValueOwnerNodeId();
    const workflowHeadId = ownerNodeId ?? ownerFromCtx;
    const workflowHead =
        workflowHeadId && state.nodes[workflowHeadId]?.nodeType === "workflow"
            ? (state.nodes[workflowHeadId] as WorkflowNode)
            : undefined;

    const hostFromCtx = useHostWorkflowNodeId();
    const hostWorkflowNodeId = props.hostWorkflowNodeId ?? hostFromCtx;

    const targetIdRef = useRef<string>(randomUUID());

    const expectedTypes: Value["type"][] = useMemo(() => {
        const list = types && types.length > 0 ? types : ["any"];
        return list as Value["type"][];
    }, [types]);

    const acceptsAny = expectedTypes.includes("any");

    const isPlaceholderVariable = (v: Variable) => v.ownerNodeId === "" && v.variableId === "";

    const makeEmptyVariablePlaceholder = (): Variable => ({
        nodeType: "variable",
        ownerNodeId: "",
        variableId: "",
        isSpawn: false,
    });

    const makeLiteralPlaceholder = (t: Value["type"]): Value => {
        if (t === "number") return { nodeType: "value", isLiteral: true, type: "number", value: 0 };
        if (t === "boolean") return { nodeType: "value", isLiteral: true, type: "boolean", value: false };
        if (t === "string") return { nodeType: "value", isLiteral: true, type: "string", value: "" };
        // For team/object/player/agent/list/any, literal values are strings in the schema today.
        return { nodeType: "value", isLiteral: true, type: t, value: "" };
    };

    const resolveTypeForExpr = (expr: Expression): Value["type"] | null => {
        return resolveExpressionType(expr, workflowHead, state.nodes);
    };

    const isVariableInScope = (v: Variable): boolean => {
        // If we don't have enough context (or the owner isn't in this workflow), don't restrict.
        if (!workflowHead || !hostWorkflowNodeId) return true;

        const ownerLoc = findWorkflowNode(workflowHead, v.ownerNodeId);
        if (!ownerLoc) return true; // ownerNodeId isn't a workflow node (future basis vars etc.)

        // Not usable on the owner node itself (only in its body or after it in parent's body).
        if (ownerLoc.node.id === hostWorkflowNodeId) return false;

        // Allowed inside owner's body subtree.
        for (const child of ownerLoc.node.body ?? []) {
            if (child && containsWorkflowNode(child, hostWorkflowNodeId)) return true;
        }

        // Allowed in any following siblings after owner in parent's body subtree.
        const parent = ownerLoc.parent;
        const parentIndex = ownerLoc.parentIndex;
        if (parent && typeof parentIndex === "number") {
            const siblings = parent.body ?? [];
            for (let i = parentIndex + 1; i < siblings.length; i++) {
                const sib = siblings[i];
                if (sib && containsWorkflowNode(sib, hostWorkflowNodeId)) return true;
            }
        }

        return false;
    };

    const getVariableType = (variable: Variable): Value["type"] => {
        if (!workflowHeadId) return "any";
        const head = workflowHead ? state.nodes[workflowHeadId] : undefined;
        if (!head || head.nodeType !== "workflow") return "any";
        const loc = findWorkflowNode(head, variable.ownerNodeId);
        const owner = loc?.node;
        const info = owner?.variables?.[variable.variableId];
        if (info?.type) return info.type;

        // Non-workflow owner (basis node).
        const basis = state.nodes[variable.ownerNodeId];
        if (basis && (basis.nodeType === "team" || basis.nodeType === "object" || basis.nodeType === "player" || basis.nodeType === "function")) {
            return basis.nodeType;
        }
        return "any";
    };
    
    const type = value.nodeType === "value" ? value.type : getVariableType(value as Variable);

    const dragInfo = useMemo(() => {
        const expr = dragged?.expr ?? null;
        if (!expr) return { expr: null as Expression | null, exprType: null as Value["type"] | null, mode: null as DraggedExpression["mode"] | null };
        return { expr, exprType: resolveTypeForExpr(expr), mode: dragged?.mode ?? null };
    }, [dragged, workflowHead]);

    const canAcceptDrop = (expr: Expression | null): boolean => {
        if (!inUse) return false;
        if (!expr) return false;

        // Spawn variables are immutable “anchors”: draggable (copy) but never droppable onto.
        if (value.nodeType === "variable" && value.isSpawn) return false;

        if (mustBeVariable && expr.nodeType !== "variable") return false;
        if (expr.nodeType === "variable") {
            if (isPlaceholderVariable(expr)) return false;
            if (!isVariableInScope(expr)) return false;
        }

        const exprType = resolveTypeForExpr(expr);
        if (!exprType) return false;
        if (acceptsAny) return true;
        return expectedTypes.includes(exprType);
    };

    const isHovered = hoveredTargetId === targetIdRef.current;

    const highlightShape: "round" | "hex" | "square" = (() => {
        // For union slots, prefer the explicit `type` hint when it’s a concrete shape.
        const hint = type
        if (hint === "number" || hint === "string" || hint === "boolean") return "round";
        if (hint === "team" || hint === "object" || hint === "player" || hint === "agent") return "hex";
        if (acceptsAny) return "square";

        // Otherwise infer from expectedTypes if possible.
        const set = new Set(expectedTypes);
        if (set.size === 1) {
            const only = expectedTypes[0];
            if (only === "number" || only === "string" || only === "boolean") return "round";
            if (only === "team" || only === "object" || only === "player" || only === "agent") return "hex";
        }
        return "square";
    })();

    const hexClip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" } as const;

    const onDragOver = (e: React.DragEvent) => {
        const dropped = readDraggedExpression(e.dataTransfer) ?? dragInfo.expr;
        if (!canAcceptDrop(dropped)) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = dragInfo.mode === "move" ? "move" : "copy";
        setHoveredTargetId(targetIdRef.current);
    };

    const onDragLeave = () => {
        if (hoveredTargetId === targetIdRef.current) setHoveredTargetId(null);
    };

    const clearSourceAfterMove = (payload: DraggedExpression) => {
        if (!payload.sourceRef) return;

        const sourceMustBeVar = Boolean(payload.sourceMustBeVariable);
        if (sourceMustBeVar) {
            replaceExpressionInPlace(payload.sourceRef, makeEmptyVariablePlaceholder());
            return;
        }

        const movedType = payload.expr ? resolveTypeForExpr(payload.expr) : null;
        const allowed = payload.sourceExpectedTypes && payload.sourceExpectedTypes.length > 0 ? payload.sourceExpectedTypes : null;
        const sourceAcceptsAny = Boolean(allowed?.includes("any"));
        const chosen =
            movedType && (sourceAcceptsAny || !allowed || allowed.includes(movedType))
                ? movedType
                : (allowed?.[0] ?? "any");

        if (chosen === "number" || chosen === "string" || chosen === "boolean") {
            replaceExpressionInPlace(payload.sourceRef, makeLiteralPlaceholder(chosen));
            return;
        }

        // Non-primitive “empty parameter” placeholder.
        replaceExpressionInPlace(payload.sourceRef, makeLiteralPlaceholder(chosen));
    };

    const onDrop = (e: React.DragEvent) => {
        const dropped = readDraggedExpression(e.dataTransfer) ?? dragged?.expr ?? null;
        if (!canAcceptDrop(dropped) || !dropped) return;
        e.preventDefault();
        e.stopPropagation();

        const next = cloneExpression(dropped);
        if (next.nodeType === "variable") next.isSpawn = false;

        // Replace target expression in-place.
        if (dragged?.mode === "move" && dragged.sourceRef && dragged.sourceRef === value) {
            // Dragging onto itself: no-op.
        } else {
            replaceExpressionInPlace(value, next);
        }

        if (dragged?.mode === "move") {
            clearSourceAfterMove(dragged);
        }

        setHoveredTargetId(null);
        if (workflowHeadId) editor.updateNode(workflowHeadId, {});
    };

    const isDraggable = Boolean(inUse) && !(
        value.nodeType === "variable" && isPlaceholderVariable(value)
    );

    const startDragPayload = (): DraggedExpression => {
        const base: DraggedExpression = {
            expr: value,
            mode: "move",
            sourceRef: value,
            sourceExpectedTypes: expectedTypes,
            sourceMustBeVariable: mustBeVariable,
        };
        // Spawn variables always copy.
        if (value.nodeType === "variable" && value.isSpawn) {
            return { expr: value, mode: "copy" };
        }
        return base;
    };

    const onDragStart = (e: React.DragEvent) => {
        if (!isDraggable) return;
        const payload = startDragPayload();
        e.dataTransfer.effectAllowed = payload.mode;
        e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(payload.expr));
        e.dataTransfer.setData("text/plain", JSON.stringify(payload.expr));
        setDragged(payload);
    };

    const onDragEnd = () => setDragged(null);

    const renderedValue = (
        <>
            {value.nodeType === "variable" ? (
                <VariableComponent variable={value} ownerNodeId={workflowHeadId} expectedType={type} acceptsAny={acceptsAny} />
            ) : null}
            {value.nodeType === "value" && value.type == "string" ? <StringValueComponent value={value as Value<"string">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "number" ? <NumberValueComponent value={value as Value<"number">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "boolean" ? <BooleanValueComponent value={value as Value<"boolean">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "player" ? <PlayerValueComponent value={value as Value<"player">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "agent" ? <AgentValueComponent value={value as Value<"agent">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "team" ? <TeamValueComponent value={value as Value<"team">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "object" ? <ObjectValueComponent value={value as Value<"object">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "function" ? <FunctionValueComponent value={value as Value<"function">} inUse={inUse} /> : null}
        </>
    );

    const overlayClass =
        highlightShape === "round"
            ? "rounded-full"
            : highlightShape === "hex"
                ? ""
                : "rounded-sm";

    return (
        <ValueOwnerProvider ownerNodeId={workflowHeadId}>
            <HostWorkflowNodeIdContext.Provider value={hostWorkflowNodeId}>
                <div
                    className="nodrag inline-flex relative"
                    draggable={isDraggable}
                    onPointerDown={(e) => {
                        // Prevent ReactFlow node-drag from hijacking pointer events intended for parameter drag/drop.
                        e.stopPropagation();
                    }}
                    onDragStart={onDragStart}
                    onDragEnd={onDragEnd}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                >
                    <div className="relative z-0 inline-flex">
                        {renderedValue}
                    </div>
                    {isHovered ? (
                        <div
                            className={`pointer-events-none absolute inset-0 z-10 border-2 border-white ${overlayClass}`}
                            style={highlightShape === "hex" ? hexClip : undefined}
                        />
                    ) : null}
                </div>
            </HostWorkflowNodeIdContext.Provider>
        </ValueOwnerProvider>
    );
}

export const ValueOperationList = [
    ...StringOperationList,
    ...NumberOperationList,
    ...BooleanOperationList,
] as const;