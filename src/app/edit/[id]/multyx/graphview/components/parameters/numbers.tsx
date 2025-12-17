import { Value } from "@edit/reducer/types";

// circular, but it's fine
import { ValueComponent } from "./values";
import { useRef } from "react";
import { useEditor } from "@edit/reducer/provider";
import { randomUUID } from "@edit/utils";
import { readDraggedValue, replaceValueInPlace, useValueDrop } from "./valuedrop";
import { useValueOwnerNodeId } from "./valueowner";

const baseShape = "inline-flex items-center justify-center bg-teal-500 font-mono text-nowrap text-white w-min text-lg rounded-full p-px border-2 border-black/20";

export function NumberTemplateComponent() {
    return <div className={baseShape}>
        <span>Number</span>
    </div>;
}

function NumberInput({ value }: { value: Value<"number"> }) {
    if(value.isLiteral == false) return null;

    return <div className="p-px rounded-full bg-teal-600 border-2 border-black/20 flex items-center">
        <input
            type="text"
            className="min-w-10 h-8 text-xl border-none field-sizing-content text-center leading-none"
            defaultValue={value.value.toString()}
            onDrop={e => e.preventDefault()}
            onBlur={e => value.value = parseInt(e.target.value)}
        />
    </div>
}

export function NumberValueComponent({ value, inUse }: { value: Value<"number">, inUse?: boolean }) {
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
                <NumberInput value={value} />
            </div>
        );
    }

    const operation = NumberOperationList.find(o => o.operation == value.operation);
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

export const NumberOperationList = [
    {
        operation: "add",
        description: "Add two values together",
        component: (parameters: [Value<"number">, Value<"number">], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <NumberValueComponent value={parameters[0]} inUse={inUse} />
                <span className="leading-none">+</span>
                <NumberValueComponent value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "round",
        description: "Round the value to the nearest integer",
        component: (parameters: [Value<"number">], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <span className="leading-none">round</span>
                <NumberValueComponent value={parameters[0]} inUse={inUse} />
            </div>
    },
    {
        operation: "toNumber",
        description: "Convert a value to a number",
        component: (parameters: [Value<"string"> | Value<"boolean">], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <span className="leading-none">turn</span>
                <ValueComponent value={parameters[0]} inUse={inUse} />
                <span className="leading-none">into a number</span>
            </div>
    }
] as const;