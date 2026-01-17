import { type ListValue, type Parameter, type ParameterType, ListValueOperationVariants, ValueParameterInfo } from "../../../reducer/types";
import { ParameterComponent } from "./parameter";
import { useEditor } from "@edit/reducer/provider";
import { useValueOwnerNodeId } from "./valueowner";
import { resolveExpressionType } from "./valuedrop";
import { createParameterDefault, getOperationParameterTypes } from "@edit/workflow/utils";
import { useMemo, useEffect } from "react";
import { Plus } from "lucide-react";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white w-min rounded-full p-px border-2 border-black/20";

function ListLiteralComponent({ 
    value, 
    inUse, 
    ownerNodeId,
    hostWorkflowNodeId,
    highlighted,
    size,
}: { 
    value: ListValue & { isLiteral: true };
    inUse?: boolean;
    ownerNodeId?: string;
    hostWorkflowNodeId?: string;
    highlighted?: boolean;
    size?: "sm" | "md";
}) {
    const { state, editor } = useEditor();
    const ownerFromCtx = useValueOwnerNodeId();
    const workflowHeadId = ownerNodeId ?? ownerFromCtx;

    // Get workflow head for type resolution
    const workflowHead = workflowHeadId && state.nodes[workflowHeadId]?.nodeType === "workflow"
        ? state.nodes[workflowHeadId]
        : undefined;

    // Access values array - now properly typed when isLiteral is true
    const values = useMemo(() => (value.values as Parameter[]) ?? [], [value.values]);

    // Determine the item type based on the values
    const inferredItemType = useMemo((): ParameterType => {
        if (values.length === 0) {
            // Empty list defaults to "any"
            return "any";
        }

        // Get types of all values
        const types: ParameterType[] = [];
        for (const val of values) {
            const type = resolveExpressionType(val, workflowHead, state);
            if (type) types.push(type);
        }

        if (types.length === 0) return "any";

        // Check if all types are the same
        const firstType = types[0]!;
        const allSame = types.every(t => {
            if (typeof t === "string" && typeof firstType === "string") {
                return t === firstType;
            }
            if (typeof t === "object" && typeof firstType === "object" && t && firstType) {
                return JSON.stringify(t) === JSON.stringify(firstType);
            }
            return false;
        });

        return allSame ? firstType : "any";
    }, [values, state, workflowHead]);

    // Update the itemType of the list itself when inference changes
    useEffect(() => {
        const currentType = value.itemType as ParameterType;
        const nextType = inferredItemType;

        // Deep comparison for ListValueType objects vs strings
        const isSame = typeof currentType === "string" && typeof nextType === "string"
            ? currentType === nextType
            : JSON.stringify(currentType) === JSON.stringify(nextType);

        if (!isSame) {
            value.itemType = nextType;
            if (workflowHeadId) {
                editor.updateNode(workflowHeadId, {});
            }
        }
    }, [inferredItemType, value, workflowHeadId, editor]);

    const addValue = () => {
        const newValue = createParameterDefault(inferredItemType);
        (value.values as Parameter[]).push(newValue);
        if (workflowHeadId) {
            editor.updateNode(workflowHeadId, {});
        }
    };

    return (
        <div className={`inline-flex items-center gap-2 ${ValueParameterInfo.list.bgColor} rounded-sm px-2 py-1 border-2 ${highlighted ? "border-white" : "border-black/20"}`}>
            <span className={`text-white font-mono ${size === "sm" ? "text-xs" : "text-lg"}`}>List of</span>
            <div className="flex items-center gap-1">
                {values.map((val, index) => (
                    <ParameterComponent
                        key={index}
                        value={val}
                        types={[inferredItemType]}
                        inUse={inUse}
                        ownerNodeId={workflowHeadId}
                        hostWorkflowNodeId={hostWorkflowNodeId}
                        size={size}
                    />
                ))}
                <button
                    onClick={addValue}
                    className={`flex items-center justify-center ${size === "sm" ? "w-4 h-4" : "w-6 h-6"} rounded-full ${ValueParameterInfo.list.bgColorDark} hover:opacity-80 text-white font-bold text-sm border-2 border-black/20`}
                    type="button"
                >
                    <Plus className={size === "sm" ? "w-3 h-3" : "w-4 h-4"} />
                </button>
            </div>
        </div>
    );
}

function ListOperationComponent({
    value,
    inUse,
    ownerNodeId,
    hostWorkflowNodeId,
    highlighted,
    size,
}: {
    value: ListValue & { isLiteral: false };
    inUse?: boolean;
    ownerNodeId?: string;
    hostWorkflowNodeId?: string;
    highlighted?: boolean;
    size?: "sm" | "md";
}) {
    const { state } = useEditor();
    
    const operation = Object.values(ListValueOperationVariants).find(o => o.operation === value.operation);
    if (!operation) return null;

    return (
        <div className={`${baseShape} ${ValueParameterInfo.list.bgColor} ${highlighted ? "border-white" : "border-black/20"} ${size === "sm" ? "text-xs px-1 py-0.5" : "text-lg px-2 py-1"}`}>
            <div className="flex items-center gap-2">
                {operation.visibleString.map((label, index) => {
                    if (typeof label === "string") return <span key={index}>{label}</span>;
                    const parameter = operation.parameters[label];
                    if (parameter === undefined) return null;

                    const types = getOperationParameterTypes(
                        operation,
                        value.parameters,
                        label,
                        state,
                        ownerNodeId
                    );

                    return (
                        <ParameterComponent
                            key={index}
                            types={types}
                            value={value.parameters[label]!}
                            inUse={inUse}
                            ownerNodeId={ownerNodeId}
                            hostWorkflowNodeId={hostWorkflowNodeId}
                            size={size}
                        />
                    );
                })}
            </div>
        </div>
    );
}

export function ListValueComponent({ 
    value, 
    inUse, 
    ownerNodeId,
    hostWorkflowNodeId,
    highlighted,
    size,
}: { 
    value: ListValue;
    inUse?: boolean;
    ownerNodeId?: string;
    hostWorkflowNodeId?: string;
    highlighted?: boolean;
    size?: "sm" | "md";
}) {
    if (value.isLiteral) {
        return (
            <ListLiteralComponent 
                value={value} 
                inUse={inUse}
                ownerNodeId={ownerNodeId}
                hostWorkflowNodeId={hostWorkflowNodeId}
                highlighted={highlighted}
                size={size}
            />
        );
    }

    return (
        <ListOperationComponent
            value={value}
            inUse={inUse}
            ownerNodeId={ownerNodeId}
            hostWorkflowNodeId={hostWorkflowNodeId}
            highlighted={highlighted}
            size={size}
        />
    );
}