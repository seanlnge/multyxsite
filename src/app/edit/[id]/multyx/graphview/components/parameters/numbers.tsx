import { type Value, type Variable } from "@edit/reducer/types";

import { ParameterComponent } from "./parameter";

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
            onBlur={e => value.value = parseInt(e.target.value)}
        />
    </div>
}

export function NumberValueComponent({ value, inUse }: { value: Value<"number">, inUse?: boolean }) {
    if(value.isLiteral == true) {
        return <NumberInput value={value} />;
    }

    const operation = NumberOperationList.find(o => o.operation == value.operation);
    if(!operation) return null;
    const component = operation?.component as (parameters: (Value | Variable)[], inUse: boolean) => React.ReactNode;
    return <div className={baseShape}>
        {component(value.parameters as Parameters<typeof component>[0], inUse ?? false)}
    </div>;
}

export const NumberOperationList = [
    {
        operation: "add",
        description: "Add two values together",
        component: (parameters: [Value<"number"> | Variable, Value<"number"> | Variable], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <ParameterComponent type="number" value={parameters[0] as any} inUse={inUse} />
                <span className="leading-none">+</span>
                <ParameterComponent type="number" value={parameters[1] as any} inUse={inUse} />
            </div>
    },
    {
        operation: "round",
        description: "Round the value to the nearest integer",
        component: (parameters: [Value<"number"> | Variable], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <span className="leading-none">round</span>
                <ParameterComponent type="number" value={parameters[0] as any} inUse={inUse} />
            </div>
    },
    {
        operation: "toNumber",
        description: "Convert a value to a number",
        component: (parameters: [Value<"string"> | Value<"boolean"> | Variable], inUse: boolean) =>
            <div className="flex items-center gap-2">
                <span className="leading-none">turn</span>
                <ParameterComponent type="any" acceptedTypes={["string", "boolean"]} value={parameters[0] as any} inUse={inUse} />
                <span className="leading-none">into a number</span>
            </div>
    }
] as const;