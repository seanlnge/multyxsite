import { WorkflowNode, type Value, type Variable, type Parameter, type ParameterType, type ListValue, type ListValueType } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";
import { randomUUID } from "@edit/utils";
import { createContext, useContext, useMemo, useRef, useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/app/components/ui/tooltip";

import { StringValueComponent } from "./strings";
import { NumberValueComponent, NumberTemplateComponent } from "./numbers";
import { BooleanValueComponent, BooleanTemplateComponent } from "./booleans";
import { PlayerValueComponent, PlayerTemplateComponent } from "./player";
import { AgentValueComponent, AgentTemplateComponent } from "./agent";
import { TeamValueComponent, TeamTemplateComponent } from "./team";
import { TemplateValueComponent, TemplateComponent } from "./template";
import { FunctionValueComponent, FunctionTemplateComponent } from "./function";
import { AnyValueComponent } from "./any";
import { ListValueComponent } from "./list";
import { VariableComponent } from "./variable";

import { ValueOwnerProvider, useValueOwnerNodeId } from "./valueowner";
import { containsWorkflowNode, findWorkflowNode } from "@edit/workflow/ast";
import { getVariableMetadata, getVariableType } from "@edit/workflow/utils";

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
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { StringTemplateComponent } from "./strings";

const HostWorkflowNodeIdContext = createContext<string | undefined>(undefined);
function useHostWorkflowNodeId() {
    return useContext(HostWorkflowNodeIdContext);
}

const TEMPLATE_FIELDS = [
    { name: "x", type: "number", description: "The horizontal position in the world" },
    { name: "y", type: "number", description: "The vertical position in the world" },
    { name: "width", type: "number", description: "The width of the template" },
    { name: "height", type: "number", description: "The height of the template" },
    { name: "angle", type: "number", description: "The rotation angle in degrees" },
] as const;

function TypeBadge({ type }: { type: ParameterType }) {
    if (typeof type !== "string") return null; // Simplified for now
    switch (type) {
        case "number": return <NumberTemplateComponent />;
        case "string": return <StringTemplateComponent />;
        case "boolean": return <BooleanTemplateComponent />;
        case "player": return <PlayerTemplateComponent />;
        case "team": return <TeamTemplateComponent />;
        case "template": return <TemplateComponent />;
        case "agent": return <AgentTemplateComponent />;
        case "function": return <FunctionTemplateComponent />;
        default: return null;
    }
}

function DraggableFieldItem({
    name,
    type,
    description,
    basisNodeId,
    onDragStart: onDragStartProp,
    variableIdPrefix,
    ownerNodeIdOverride,
}: {
    name: string;
    type: ParameterType;
    description: string;
    basisNodeId: string;
    onDragStart?: () => void;
    variableIdPrefix?: string;
    ownerNodeIdOverride?: string;
}) {
    const { setDragged } = useValueDrop();

    const dragValue: Variable = {
        nodeType: "variable",
        ownerNodeId: ownerNodeIdOverride ?? basisNodeId,
        variableId: variableIdPrefix ? `${variableIdPrefix}.${name}` : name,
        isSpawn: false,
    };

    return (
        <div
            className="flex items-center gap-3 p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing"
            draggable
            onDragStart={(e) => {
                e.stopPropagation();
                e.dataTransfer.effectAllowed = "copy";
                e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(dragValue));
                e.dataTransfer.setData("text/plain", JSON.stringify(dragValue));
                setDragged({ expr: dragValue, mode: "copy" });
                onDragStartProp?.();
            }}
            onDragEnd={() => setDragged(null)}
        >
            <div className="shrink-0 transform scale-75">
                <TypeBadge type={type} />
            </div>
            <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold truncate dark:text-slate-200">{name}</span>
                <span className="text-xs text-slate-500 truncate">{description}</span>
            </div>
        </div>
    );
}

export function BasisFieldMenu({
    basisNodeId,
    type,
    onDragStart,
    variableIdPrefix,
    ownerNodeIdOverride,
}: {
    basisNodeId: string;
    type: "player" | "team" | "template" | "function";
    onDragStart?: () => void;
    variableIdPrefix?: string;
    ownerNodeIdOverride?: string;
}) {
    const { state } = useEditor();
    const node = state.nodes[basisNodeId];

    const fields = useMemo(() => {
        if (type === "template") return TEMPLATE_FIELDS;
        if (type === "player" || type === "team") {
            if (node?.nodeType === "player" || node?.nodeType === "team") {
                return Object.entries(node.node.schema ?? {}).map(([name, entry]) => ({
                    name,
                    type: entry.type,
                    description: "No description",
                }));
            }
        }
        return [];
    }, [type, node]);

    if (fields.length === 0 && type !== "function") return (
        <div className="p-4 text-xs text-slate-500 italic">No fields found for this {type}.</div>
    );

    if (type === "function") return (
        <div className="p-4 text-xs text-slate-500 italic">Functions do not have fields yet.</div>
    );

    return (
        <div className="flex flex-col p-1 min-w-[220px] max-h-[300px] overflow-y-auto">
            <div className="px-2 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {type} Fields
            </div>
            {fields.map((f) => (
                <DraggableFieldItem
                    key={f.name}
                    name={f.name}
                    type={f.type}
                    description={f.description}
                    basisNodeId={basisNodeId}
                    onDragStart={onDragStart}
                    variableIdPrefix={variableIdPrefix}
                    ownerNodeIdOverride={ownerNodeIdOverride}
                />
            ))}
        </div>
    );
}

function isListValueType(t: ParameterType): t is ListValueType {
    return typeof t === "object" && t !== null && "nodeType" in t && t.nodeType === "list";
}

function extractPrimitiveType(t: ParameterType): Value["type"] | null {
    if (typeof t === "string") return t;
    // For ListValueType, we can't directly use it as a Value["type"], return null or handle specially
    return null;
}

/**
 * Resolves operation generics to ParameterType[].
 * Operations should always have resolved types (no number[] dependencies),
 * but we filter them out for type safety in case the type system allows them.
 */
export function resolveOperationGenerics(generics: (ParameterType | number[])[]): ParameterType[] {
    return generics.filter((g): g is ParameterType => 
        typeof g === "string" || (typeof g === "object" && g !== null && "nodeType" in g)
    );
}

export function ParameterComponent(props: {
    value: Parameter;
    inUse?: boolean;
    ownerNodeId?: string;
    types: ParameterType[];
    mustBeVariable?: boolean;
    hostWorkflowNodeId?: string;
}) {
    const { value, inUse, ownerNodeId, types } = props;
    const mustBeVariable = Boolean(props.mustBeVariable);

    const { state, editor } = useEditor();

    const [isTooltipOpen, setIsTooltipOpen] = useState(false);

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

    const expectedTypes: ParameterType[] = useMemo(() => {
        const list = types && types.length > 0 ? types : (["any"] as ParameterType[]);
        return list as ParameterType[];
    }, [types]);

    const acceptsAny = expectedTypes.some(t => typeof t === "string" && t === "any");

    const isPlaceholderVariable = (v: Variable) => v.ownerNodeId === "" && v.variableId === "";

    const makeEmptyVariablePlaceholder = (): Variable => ({
        nodeType: "variable",
        ownerNodeId: "",
        variableId: "",
        isSpawn: false,
    });

    const makeLiteralPlaceholder = (t: ParameterType): Parameter => {
        if (typeof t === "string") {
            const primitiveType = t as Value["type"];
            if (primitiveType === "number") return { nodeType: "value", isLiteral: true, type: "number", value: 0 };
            if (primitiveType === "boolean") return { nodeType: "value", isLiteral: true, type: "boolean", value: false };
            if (primitiveType === "string") return { nodeType: "value", isLiteral: true, type: "string", value: "" };
            // For team/object/player/agent/any, literal values are strings in the schema today.
            return { nodeType: "value", isLiteral: true, type: primitiveType, value: "" };
        }
        // For ListValueType, create a literal list placeholder
        return { nodeType: "list", isLiteral: true, itemType: t.itemType, values: [] };
    };

    const resolveTypeForExpr = (expr: Expression): ParameterType | null => {
        return resolveExpressionType(expr, workflowHead, state);
    };

    const isVariableInScope = (v: Variable): boolean => {
        // Global variables (spawned in workflow heads or basis nodes) are always in scope.
        if (v.ownerNodeId in state.nodes) return true;

        // If we don't have enough context (or the owner isn't in this workflow), don't restrict.
        if (!workflowHead || !hostWorkflowNodeId) return true;

        const ownerLoc = findWorkflowNode(workflowHead, v.ownerNodeId);
        if (!ownerLoc) return false; // local variable from another workflow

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

    const isExpressionInScope = (expr: Expression): boolean => {
        if (expr.nodeType === "variable") {
            if (isPlaceholderVariable(expr)) return false;
            return isVariableInScope(expr);
        }
        // It's a Value or ListValue. If it's a literal, it's always in scope.
        if (expr.isLiteral) return true;
        // If it's an operation, all its parameters must be in scope.
        if ("parameters" in expr && Array.isArray(expr.parameters)) {
            return expr.parameters.every(p => isExpressionInScope(p));
        }
        return true;
    };
    
    const getValueType = (): Value["type"] | null => {
        if (value.nodeType === "value") return value.type;
        if (value.nodeType === "list") return null; // Lists don't have a direct Value["type"]
        const paramType = getVariableType(state, value as Variable, workflowHeadId!);
        // Extract primitive type if it's a string, otherwise return null
        return typeof paramType === "string" ? paramType : null;
    };
    
    const type = getValueType();

    const currentType = useMemo(() => {
        return resolveTypeForExpr(value);
    }, [value, workflowHead, state]);

    const typeString = useMemo(() => {
        const fmt = (t: ParameterType | null | undefined): string => {
            if (!t) return "any";
            if (typeof t === "string") return t;
            if (isListValueType(t)) return `List<${fmt(t.itemType)}>`;
            return "any";
        };

        const cur = fmt(currentType);
        if (value.nodeType === "variable" && isPlaceholderVariable(value as Variable)) {
            if (expectedTypes.length === 1) return `Expected: ${fmt(expectedTypes[0])}`;
            return `Expected: ${expectedTypes.map(t => fmt(t)).join(" | ")}`;
        }
        return cur;
    }, [currentType, value, expectedTypes]);

    const dragInfo = useMemo(() => {
        const expr = dragged?.expr ?? null;
        if (!expr) return { expr: null as Expression | null, exprType: null as ParameterType | null, mode: null as DraggedExpression["mode"] | null };
        return { expr, exprType: resolveTypeForExpr(expr), mode: dragged?.mode ?? null };
    }, [dragged, workflowHead]);

    const canAcceptDrop = (expr: Expression | null): boolean => {
        if (!inUse || !expr) return false;

        // Spawn variables are immutable "anchors": draggable (copy) but never droppable onto.
        if (value.nodeType === "variable" && value.isSpawn) return false;

        if (mustBeVariable && expr.nodeType !== "variable") return false;

        // Recursively check if all variables in the expression are in scope.
        if (!isExpressionInScope(expr)) return false;

        const exprType = resolveTypeForExpr(expr);
        if (!exprType) return false;
        if (acceptsAny) return true;
        
        // Check if exprType matches any of the expected types
        return expectedTypes.some(expectedType => {
            if (typeof exprType === "string" && typeof expectedType === "string") {
                return exprType === expectedType;
            }
            if (isListValueType(exprType) && isListValueType(expectedType)) {
                // If target list expects "any" item type, it accepts any list.
                if (typeof expectedType.itemType === "string" && expectedType.itemType === "any") return true;

                // Deep comparison of list types (simplified - may need recursion for nested lists)
                return JSON.stringify(exprType) === JSON.stringify(expectedType);
            }
            return false;
        });
    };

    const isHovered = hoveredTargetId === targetIdRef.current;

    const highlightShape: "round" | "hex" | "square" = (() => {
        // For union slots, prefer the explicit `type` hint when it's a concrete shape.
        if (type) {
            if (type === "number" || type === "string" || type === "boolean") return "round";
            if (type === "team" || type === "template" || type === "player" || type === "agent") return "hex";
        }
        // Lists are square shape
        if (value.nodeType === "list") return "square";
        if (acceptsAny) return "square";

        // Otherwise infer from expectedTypes if possible.
        if (expectedTypes.length === 1) {
            const only = expectedTypes[0];
            if (only && typeof only === "string") {
                if (only === "number" || only === "string" || only === "boolean") return "round";
                if (only === "team" || only === "template" || only === "player" || only === "agent") return "hex";
            }
            if (only && isListValueType(only)) return "square";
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
        const sourceAcceptsAny = Boolean(allowed?.some(t => typeof t === "string" && t === "any"));
        const chosen: ParameterType =
            movedType && allowed && (sourceAcceptsAny || allowed.some(t => {
                if (typeof movedType === "string" && typeof t === "string") return movedType === t;
                if (isListValueType(movedType) && isListValueType(t)) {
                    return JSON.stringify(movedType) === JSON.stringify(t);
                }
                return false;
            }))
                ? movedType
                : (allowed?.[0] ?? ("any" as ParameterType));

        replaceExpressionInPlace(payload.sourceRef, makeLiteralPlaceholder(chosen));
    };

    const onDrop = (e: React.DragEvent) => {
        const dropped = readDraggedExpression(e.dataTransfer) ?? dragged?.expr ?? null;
        if (!canAcceptDrop(dropped) || !dropped) return;
        e.preventDefault();
        e.stopPropagation();

        // Dragging onto itself should be a full no-op (don't clear the source).
        if (dragged?.mode === "move" && dragged.sourceRef && dragged.sourceRef === value) {
            setHoveredTargetId(null);
            return;
        }

        const next = cloneExpression(dropped);
        if (next.nodeType === "variable") next.isSpawn = false;

        // Replace target expression in-place.
        replaceExpressionInPlace(value, next);

        if (dragged?.mode === "move") {
            clearSourceAfterMove(dragged);
        }

        setHoveredTargetId(null);
        if (workflowHeadId) editor.updateNode(workflowHeadId, {});
    };

    const isDraggable = inUse && !(
        value.nodeType === "variable" && isPlaceholderVariable(value)
    );

    const startDragPayload = (): DraggedExpression | null => {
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
        if(!payload) return;
        e.stopPropagation();
        e.dataTransfer.effectAllowed = payload.mode;
        e.dataTransfer.setData(MULTYX_VALUE_MIME, JSON.stringify(payload.expr ?? null));
        e.dataTransfer.setData("text/plain", JSON.stringify(payload.expr ?? null));
        setDragged(payload);
    };

    const onDragEnd = (e: React.DragEvent) => {
        e.stopPropagation();
        setDragged(null);
    };

    const renderedValue = (
        <>
            {value?.nodeType === "variable" ?
                <VariableComponent variable={value as Variable} ownerNodeId={workflowHeadId} expectedType={type ? (type as ParameterType) : getVariableType(state, value as Variable, workflowHeadId!)} />
                : value.nodeType === "list" ?
                    <ListValueComponent value={value as ListValue} inUse={inUse} ownerNodeId={workflowHeadId} hostWorkflowNodeId={hostWorkflowNodeId} />
                : value.type == "string" ? <StringValueComponent value={value as Value<"string">} inUse={inUse} ownerNodeId={workflowHeadId} hostWorkflowNodeId={hostWorkflowNodeId} />
                : value.type == "number" ? <NumberValueComponent value={value as Value<"number">} inUse={inUse} ownerNodeId={workflowHeadId} hostWorkflowNodeId={hostWorkflowNodeId} />
                : value.type == "boolean" ? <BooleanValueComponent value={value as Value<"boolean">} inUse={inUse} ownerNodeId={workflowHeadId} hostWorkflowNodeId={hostWorkflowNodeId} />
                : value.type == "player" ? <PlayerValueComponent value={value as Value<"player">} inUse={inUse} />
                : value.type == "agent" ? <AgentValueComponent value={value as Value<"agent">} inUse={inUse} />
                : value.type == "team" ? <TeamValueComponent value={value as Value<"team">} inUse={inUse} />
                : value.type == "template" ? <TemplateValueComponent value={value as Value<"template">} inUse={inUse} />
                : value.type == "function" ? <FunctionValueComponent value={value as Value<"function">} inUse={inUse} />
                : value.type == "any" ? <AnyValueComponent value={value as Value<"any">} inUse={inUse} />
                : null
            }
        </>
    );

    const overlayClass =
        highlightShape === "round"
            ? "rounded-full"
            : highlightShape === "hex"
                ? ""
                : "rounded-sm";

    const trigger = (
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
                            {(isHovered || isTooltipOpen) ? (
                                <div
                                    className={`pointer-events-none absolute inset-0 z-10 border-2 border-white ${overlayClass}`}
                                    style={highlightShape === "hex" ? hexClip : undefined}
                                />
                            ) : null}
                        </div>
    );

    return (
        <ValueOwnerProvider ownerNodeId={workflowHeadId}>
            <HostWorkflowNodeIdContext.Provider value={hostWorkflowNodeId}>
                <Tooltip open={isTooltipOpen} onOpenChange={setIsTooltipOpen}>
                    <TooltipTrigger asChild>
                        {trigger}
                    </TooltipTrigger>
                    <TooltipContent side="top" className="bg-slate-900 text-white border-none text-xs font-mono">
                        {typeString}
                    </TooltipContent>
                </Tooltip>
            </HostWorkflowNodeIdContext.Provider>
        </ValueOwnerProvider>
    );
}