import { Value } from "@edit/reducer/types";
import { useRef } from "react";
import { useEditor } from "@edit/reducer/provider";
import { randomUUID } from "@edit/utils";

// circular, but it's fine
import { ValueComponent } from "./values";
import { NumberValueComponent } from "./numbers";
import { readDraggedValue, replaceValueInPlace, useValueDrop } from "./valuedrop";
import { useValueOwnerNodeId } from "./valueowner";

const baseShape = "inline-flex items-center justify-center bg-sky-500 font-mono text-nowrap text-white w-min text-lg rounded-full p-px border-2 border-black/20";

export function StringTemplateComponent() {
    return <div className={baseShape}>
        <span>String</span>
    </div>;
}

function StringInput({ value }: { value: Value<"string"> }) {
    if(value.isLiteral == false) return null;

    return <div className="p-px rounded-full bg-sky-600 border-2 border-black/20 flex items-center">
        <input
            type="text"
            className="min-w-10 h-8 text-xl border-none field-sizing-content text-center leading-none"
            defaultValue={value.value}
            onDrop={e => e.preventDefault()}
            onBlur={e => value.value = e.target.value}
        />
    </div>
}

export function StringValueComponent({ value, inUse }: { value: Value<"string">, inUse?: boolean }) {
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
        if (dragged.type !== value.type) return; // let parent handle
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
                <StringInput value={value} />
            </div>
        );
    }

    const operation = StringOperationList.find(o => o.operation == value.operation);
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

export const StringOperationList = [
    {
        operation: "concat",
        description: "Concatenate two strings together",
        component: (parameters: [Value<"string">, Value<"string">], inUse: boolean) =>
            <div className="flex flex-row items-center justify-center gap-2">
                <StringValueComponent value={parameters[0]} inUse={inUse} />
                <span className="leading-none">+</span>
                <StringValueComponent value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "substring",
        description: "Get a portion of a string",
        component: (parameters: [Value<"string">, Value<"number">, Value<"number">], inUse: boolean) =>
            <div className="flex flex-row items-center justify-center gap-2">
                <StringValueComponent value={parameters[0]} inUse={inUse} />
                <span className="leading-none">[</span>
                <NumberValueComponent value={parameters[1]} inUse={inUse} />
                <span className="leading-none">:</span>
                <NumberValueComponent value={parameters[2]} inUse={inUse} />
                <span className="leading-none">]</span>
            </div>
    },
    {
        operation: "toString",
        description: "Convert a value to a string",
        component: (parameters: [Value<"number"> | Value<"boolean">], inUse: boolean) =>
            <div className="flex flex-row items-center justify-center">
                <ValueComponent value={parameters[0]} inUse={inUse} />
            </div>
    }
] as const;
