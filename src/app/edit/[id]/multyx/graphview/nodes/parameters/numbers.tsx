import { Value } from "@edit/reducer/types";

// circular, but it's fine
import { ValueComponent } from "./values";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";

function NumberInput({ value }: { value: Value<"number"> }) {
    if(value.isLiteral == false) return null;

    return <div className="p-1 rounded-full bg-blue-400 border-2 border-black/20 flex items-center">
        <input
            type="text"
            className="min-w-10 h-8 text-xl border-none field-sizing-content text-center leading-none"
            defaultValue={value.value.toString()}
            onBlur={e => value.value = parseInt(e.target.value)}
        />
    </div>
}

export function NumberValueComponent({ value }: { value: Value<"number"> }) {
    if(value.isLiteral == true) return <NumberInput value={value} />

    const operation = NumberOperationList.find(o => o.operation == value.operation);
    if(!operation) return null;
    const component = operation?.component as (parameters: Value[]) => React.ReactNode;
    return <div className="bg-blue-400 p-1 text-xl rounded-full flex items-center border-2 border-black/20">
        {component(value.parameters as Parameters<typeof component>[0])}
    </div>
}

export const NumberOperationList = [
    {
        operation: "add",
        description: "Add two values together",
        component: (parameters: [Value<"number">, Value<"number">]) =>
            <div className="flex items-center gap-2">
                <NumberValueComponent value={parameters[0]} />
                <span className="leading-none">+</span>
                <NumberValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "round",
        description: "Round the value to the nearest integer",
        component: (parameters: [Value<"number">]) =>
            <div className="flex items-center">
                <NumberValueComponent value={parameters[0]} />
            </div>
    },
    {
        operation: "toNumber",
        description: "Convert a value to a number",
        component: (parameters: [Value<"string"> | Value<"boolean">]) =>
            <div className="flex items-center">
                <ValueComponent value={parameters[0]} />
            </div>
    }
] as const;