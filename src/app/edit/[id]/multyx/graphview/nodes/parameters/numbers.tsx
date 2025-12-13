import { Value } from "@edit/reducer/types";

// circular, but it's fine
import { ValueComponent } from "./values";
import { useEffect, useRef, useState } from "react";

function NumberInput({ value }: { value: Value<"number"> }) {
    if(value.isLiteral == false) return null;

    const spanRef = useRef<HTMLSpanElement>(null);
    const [content, setContent] = useState(String(value.value));
    const [width, setWidth] = useState(0);

    useEffect(() => {
        setWidth(spanRef.current?.offsetWidth ?? 0);
    }, [content]);

    return <div className="flex flex-row items-center justify-center">
        <span className="absolute invisible px-4 pointer-events-none" ref={spanRef}>{content}</span>
        <input
            type="text"
            className="px-2 py-1 field-sizing-content rounded-full border border-gray-50 bg-blue-400 text-center bg-transparent"
            value={content}
            onChange={e => setContent(e.target.value)}
            onBlur={e => value.value = parseInt(e.target.value)}
        />
    </div>
}

export function NumberValueComponent({ value }: { value: Value<"number"> }) {
    if(value.isLiteral == true) return <NumberInput value={value} />

    const operation = NumberOperationList.find(o => o.operation == value.operation);
    if(!operation) return null;
    const component = operation?.component as (parameters: Value[]) => React.ReactNode;
    return <div className="flex flex-row items-center justify-center bg-blue-400 px-2 py-1 rounded-full">
        {component(value.parameters as Parameters<typeof component>[0])}
    </div>
}

export const NumberOperationList = [
    {
        operation: "add",
        description: "Add two values together",
        component: (parameters: [Value<"number">, Value<"number">]) =>
            <div className="flex flex-row items-center justify-center">
                <NumberValueComponent value={parameters[0]} />
                <span>+</span>
                <NumberValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "round",
        description: "Round the value to the nearest integer",
        component: (parameters: [Value<"number">]) =>
            <div className="flex flex-row items-center justify-center">
                <NumberValueComponent value={parameters[0]} />
            </div>
    },
    {
        operation: "toNumber",
        description: "Convert a value to a number",
        component: (parameters: [Value<"string"> | Value<"boolean">]) =>
            <div className="flex flex-row items-center justify-center">
                <ValueComponent value={parameters[0]} />
            </div>
    }
] as const;