import { Value } from "@edit/reducer/types";

// circular, but it's fine
import { ValueComponent } from "./values";
import { NumberValueComponent } from "./numbers";

export function BooleanValueComponent({ value }: { value: Value<"boolean"> }) {
    if(value.isLiteral == true) return <div className="flex flex-row items-center justify-center p-2">
        <input type="checkbox" checked={value.value} />
    </div>

    const operation = BooleanOperationList.find(o => o.operation == value.operation);
    if(!operation) return null;
    const component = operation?.component as (parameters: Value[]) => React.ReactNode;
    return <div className="flex flex-row items-center justify-center p-2">
        {component(value.parameters as Parameters<typeof component>[0])}
    </div>
}

export const BooleanOperationList = [
    {
        operation: "and",
        description: "Logical AND of two booleans",
        component: (parameters: [Value<"boolean">, Value<"boolean">]) =>
            <div className="flex flex-row items-center justify-center p-2">
                <BooleanValueComponent value={parameters[0]} />
                <span>&&</span>
                <BooleanValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "or",
        description: "Logical OR of two booleans",
        component: (parameters: [Value<"boolean">, Value<"boolean">]) =>
            <div className="flex flex-row items-center justify-center p-2">
                <BooleanValueComponent value={parameters[0]} />
                <span>||</span>
                <BooleanValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "not",
        description: "Logical NOT of a boolean",
        component: (parameters: [Value<"boolean">]) =>
            <div className="flex flex-row items-center justify-center p-2">
                <span>!</span>
                <BooleanValueComponent value={parameters[0]} />
            </div>
    },
    {
        operation: "equals",
        description: "Check if two values are equal",
        component: (parameters: [Value, Value]) =>
            <div className="flex flex-row items-center justify-center p-2">
                <ValueComponent value={parameters[0]} />
                <span>==</span>
                <ValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "greaterThan",
        description: "Check if the first value is greater than the second",
        component: (parameters: [Value<"number">, Value<"number">]) =>
            <div className="flex flex-row items-center justify-center p-2">
                <NumberValueComponent value={parameters[0]} />
                <span>&gt;</span>
                <NumberValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "lessThan",
        description: "Check if the first value is less than the second",
        component: (parameters: [Value<"number">, Value<"number">]) =>
            <div className="flex flex-row items-center justify-center p-2">
                <NumberValueComponent value={parameters[0]} />
                <span>&lt;</span>
                <NumberValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "toBoolean",
        description: "Convert a value to a boolean",
        component: (parameters: [Value<"number"> | Value<"string">]) =>
            <div className="flex flex-row items-center justify-center p-2">
                <ValueComponent value={parameters[0]} />
            </div>
    }
] as const;

