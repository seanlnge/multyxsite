import { ValueParameterInfo, type Value, type Variable } from "@edit/reducer/types";
import { useState } from "react";

import { ParameterComponent } from "./parameter";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white w-min text-lg rounded-full p-px border-2 border-black/20";

export function BooleanTemplateComponent() {
    return <div className={`${baseShape} ${ValueParameterInfo.boolean.bgColor}`}>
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
            className={`px-2 py-px min-w-12 rounded-full border-2 border-black/20 text-center font-medium ${ValueParameterInfo.boolean.bgColor}`}
            onClick={toggle}
        >
            {currentValue ? "true" : "false"}
        </button>
    </div>
}

export function BooleanValueComponent({ value, inUse }: { value: Value<"boolean">, inUse?: boolean }) {
    if(value.isLiteral == true) {
        return <BooleanInput value={value} />;
    }

    const operation = BooleanOperationList.find(o => o.operation == value.operation);
    if(!operation) return null;
    const component = operation?.component as (parameters: (Value | Variable)[], inUse: boolean) => React.ReactNode;
    return <div className={`${baseShape} ${ValueParameterInfo.boolean.bgColor}`}>
        {component(value.parameters as Parameters<typeof component>[0], inUse ?? false)}
    </div>;
}

export const BooleanOperationList = [
    {
        operation: "and",
        description: "Logical AND of two booleans",
        component: (parameters: [Value<"boolean"> | Variable, Value<"boolean"> | Variable], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <ParameterComponent types={["boolean"]} value={parameters[0]} inUse={inUse} />
                <span className="leading-none">and</span>
                <ParameterComponent types={["boolean"]} value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "or",
        description: "Logical OR of two booleans",
        component: (parameters: [Value<"boolean"> | Variable, Value<"boolean"> | Variable], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <ParameterComponent types={["boolean"]} value={parameters[0]} inUse={inUse} />
                <span className="leading-none">or</span>
                <ParameterComponent types={["boolean"]} value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "not",
        description: "Logical NOT of a boolean",
        component: (parameters: [Value<"boolean"> | Variable], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <span className="leading-none">not</span>
                <ParameterComponent types={["boolean"]} value={parameters[0]} inUse={inUse} />
            </div>
    },
    {
        operation: "equals",
        description: "Check if two values are equal",
        component: (parameters: [Value | Variable, Value | Variable], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <ParameterComponent types={["any"]} value={parameters[0]} inUse={inUse} />
                <span className="leading-none">is equal to</span>
                <ParameterComponent types={["any"]} value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "greaterThan",
        description: "Check if the first value is greater than the second",
        component: (parameters: [Value<"number"> | Variable, Value<"number"> | Variable], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <ParameterComponent types={["number"]} value={parameters[0]} inUse={inUse} />
                <span className="leading-none">&gt;</span>
                <ParameterComponent types={["number"]} value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "lessThan",
        description: "Check if the first value is less than the second",
        component: (parameters: [Value<"number"> | Variable, Value<"number"> | Variable], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <ParameterComponent types={["number"]} value={parameters[0]} inUse={inUse} />
                <span className="leading-none">&lt;</span>
                <ParameterComponent types={["number"]} value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "toBoolean",
        description: "Convert a value to a boolean",
        component: (parameters: [Value<"number"> | Value<"string"> | Variable], inUse: boolean) =>
            <div className="flex items-center">
                <ParameterComponent types={["number", "string"]} value={parameters[0]} inUse={inUse} />
            </div>
    }
] as const;
