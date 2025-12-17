import { Value } from "@edit/reducer/types";
import { useRef, useState } from "react";
import { useEditor } from "@edit/reducer/provider";
import { randomUUID } from "@edit/utils";

// circular, but it's fine
import { ValueComponent } from "./values";
import { NumberValueComponent } from "./numbers";
import { readDraggedValue, replaceValueInPlace, useValueDrop } from "./valuedrop";
import { useValueOwnerNodeId } from "./valueowner";

const baseShape = "inline-flex items-center justify-center bg-slate-700 font-mono text-nowrap text-white w-min text-lg rounded-full p-px border-2 border-black/20";

export function BooleanTemplateComponent() {
    return <div className={baseShape}>
        <span>Boolean</span>
    </div>;
}

function BooleanInput({ value }: { value: Value<"boolean"> }) {
    if(value.isLiteral == false) return null;

    const [currentValue, setCurrentValue] = useState(value.value);

    const toggle = () => {
        const newValue = !currentValue;
        setCurrentValue(newValue);
        value.value = newValue;
    };

    return <div className="flex flex-row items-center justify-center">
        <button
            type="button"
            className="px-2 py-px min-w-12 rounded-full border-2 border-black/20 bg-slate-700 text-center font-medium"
            onClick={toggle}
        >
            {currentValue ? "true" : "false"}
        </button>
    </div>
}

export function BooleanValueComponent({ value, inUse }: { value: Value<"boolean">, inUse?: boolean }) {
    const { editor } = useEditor();
    const { hoveredTargetId, setHoveredTargetId, draggedValue } = useValueDrop();
    const targetIdRef = useRef<string>(randomUUID());
    const ownerNodeId = useValueOwnerNodeId();

    const highlight = hoveredTargetId === targetIdRef.current ? "ring-2 ring-white ring-offset-0" : "";

    const onDragOver = (e: React.DragEvent) => {
        if (!inUse) return;
        const draggedType = draggedValue?.type;
        if (!draggedType) return;
        if (draggedType !== value.type) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "copy";
        setHoveredTargetId(targetIdRef.current);
    };

    const onDragLeave = () => {
        if (hoveredTargetId === targetIdRef.current) setHoveredTargetId(null);
    };

    const onDrop = (e: React.DragEvent) => {
        if (!inUse) return;
        const dragged = readDraggedValue(e.dataTransfer) ?? draggedValue;
        if (!dragged) return;
        if (dragged.type !== value.type) return;
        e.preventDefault();
        e.stopPropagation();
        replaceValueInPlace(value as unknown as Value, dragged);
        setHoveredTargetId(null);
        if (ownerNodeId) editor.updateNode(ownerNodeId, {} as never);
    };

    if(value.isLiteral == true) {
        return (
            <div
                className={`inline-flex rounded-full ${highlight}`}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
            >
                <BooleanInput value={value} />
            </div>
        );
    }

    const operation = BooleanOperationList.find(o => o.operation == value.operation);
    if(!operation) return null;
    const component = operation?.component as (parameters: Value[], inUse: boolean) => React.ReactNode;
    return <div
        className={`${baseShape} ${highlight}`}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
    >
        {component(value.parameters as Parameters<typeof component>[0], inUse ?? false)}
    </div>;
}

export const BooleanOperationList = [
    {
        operation: "and",
        description: "Logical AND of two booleans",
        component: (parameters: [Value<"boolean">, Value<"boolean">], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <BooleanValueComponent value={parameters[0]} inUse={inUse} />
                <span className="leading-none">and</span>
                <BooleanValueComponent value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "or",
        description: "Logical OR of two booleans",
        component: (parameters: [Value<"boolean">, Value<"boolean">], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <BooleanValueComponent value={parameters[0]} inUse={inUse} />
                <span className="leading-none">or</span>
                <BooleanValueComponent value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "not",
        description: "Logical NOT of a boolean",
        component: (parameters: [Value<"boolean">], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <span className="leading-none">not</span>
                <BooleanValueComponent value={parameters[0]} inUse={inUse} />
            </div>
    },
    {
        operation: "equals",
        description: "Check if two values are equal",
        component: (parameters: [Value, Value], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <ValueComponent value={parameters[0]} inUse={inUse} />
                <span className="leading-none">is equal to</span>
                <ValueComponent value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "greaterThan",
        description: "Check if the first value is greater than the second",
        component: (parameters: [Value<"number">, Value<"number">], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <NumberValueComponent value={parameters[0]} inUse={inUse} />
                <span className="leading-none">&gt;</span>
                <NumberValueComponent value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "lessThan",
        description: "Check if the first value is less than the second",
        component: (parameters: [Value<"number">, Value<"number">], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <NumberValueComponent value={parameters[0]} inUse={inUse} />
                <span className="leading-none">&lt;</span>
                <NumberValueComponent value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "toBoolean",
        description: "Convert a value to a boolean",
        component: (parameters: [Value<"number"> | Value<"string">], inUse: boolean) =>
            <div className="flex items-center">
                <ValueComponent value={parameters[0]} inUse={inUse} />
            </div>
    }
] as const;
