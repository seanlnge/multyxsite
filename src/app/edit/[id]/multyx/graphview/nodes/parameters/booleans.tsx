import { Value } from "@edit/reducer/types";
import { useState } from "react";

// circular, but it's fine
import { ValueComponent } from "./values";
import { NumberValueComponent } from "./numbers";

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
            className="px-2 py-1 min-w-12 rounded-full border-2 border-green-600 bg-green-400 text-center font-medium"
            onClick={toggle}
        >
            {currentValue ? "true" : "false"}
        </button>
    </div>
}

export function BooleanValueComponent({ value }: { value: Value<"boolean"> }) {
    if(value.isLiteral == true) return <BooleanInput value={value} />

    const operation = BooleanOperationList.find(o => o.operation == value.operation);
    if(!operation) return null;
    const component = operation?.component as (parameters: Value[]) => React.ReactNode;
    return <div className="bg-green-400 text-xl rounded-full p-1 border-2 border-black/20">
        {component(value.parameters as Parameters<typeof component>[0])}
    </div>
}

export const BooleanOperationList = [
    {
        operation: "and",
        description: "Logical AND of two booleans",
        component: (parameters: [Value<"boolean">, Value<"boolean">]) =>
            <div className="flex items-center gap-2">
                <BooleanValueComponent value={parameters[0]} />
                <span className="leading-none">and</span>
                <BooleanValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "or",
        description: "Logical OR of two booleans",
        component: (parameters: [Value<"boolean">, Value<"boolean">]) =>
            <div className="flex items-center gap-2">
                <BooleanValueComponent value={parameters[0]} />
                <span className="leading-none">or</span>
                <BooleanValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "not",
        description: "Logical NOT of a boolean",
        component: (parameters: [Value<"boolean">]) =>
            <div className="flex items-center gap-2">
                <span className="leading-none">not</span>
                <BooleanValueComponent value={parameters[0]} />
            </div>
    },
    {
        operation: "equals",
        description: "Check if two values are equal",
        component: (parameters: [Value, Value]) =>
            <div className="flex items-center gap-2">
                <ValueComponent value={parameters[0]} />
                <span className="leading-none">is equal to</span>
                <ValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "greaterThan",
        description: "Check if the first value is greater than the second",
        component: (parameters: [Value<"number">, Value<"number">]) =>
            <div className="flex items-center gap-2">
                <NumberValueComponent value={parameters[0]} />
                <span className="leading-none">&gt;</span>
                <NumberValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "lessThan",
        description: "Check if the first value is less than the second",
        component: (parameters: [Value<"number">, Value<"number">]) =>
            <div className="flex items-center gap-2">
                <NumberValueComponent value={parameters[0]} />
                <span className="leading-none">&lt;</span>
                <NumberValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "toBoolean",
        description: "Convert a value to a boolean",
        component: (parameters: [Value<"number"> | Value<"string">]) =>
            <div className="flex items-center">
                <ValueComponent value={parameters[0]} />
            </div>
    }
] as const;
