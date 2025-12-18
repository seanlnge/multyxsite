import { ValueParameterInfo, type Value, type Variable } from "@edit/reducer/types";

import { ParameterComponent } from "./parameter";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white w-min text-lg rounded-full p-px border-2 border-black/20";

export function StringTemplateComponent() {
    return <div className={`${baseShape} ${ValueParameterInfo.string.bgColor}`}>
        <span>String</span>
    </div>;
}

function StringInput({ value }: { value: Value<"string"> }) {
    if(value.isLiteral == false) return null;

    return <div className={`p-px rounded-full ${ValueParameterInfo.string.bgColorDark} border-2 border-black/20 flex items-center`}>
        <input
            type="text"
            className="min-w-10 h-8 text-xl border-none field-sizing-content text-center leading-none"
            defaultValue={value.value}
            onBlur={e => value.value = e.target.value}
        />
    </div>
}

export function StringValueComponent({ value, inUse }: { value: Value<"string">, inUse?: boolean }) {
    if(value.isLiteral == true) {
        return <StringInput value={value} />;
    }

    const operation = StringOperationList.find(o => o.operation == value.operation);
    if(!operation) return null;
    const component = operation?.component as (parameters: (Value | Variable)[], inUse: boolean) => React.ReactNode;
    return <div className={`${baseShape} ${ValueParameterInfo.string.bgColor}`}>
        {component(value.parameters as Parameters<typeof component>[0], inUse ?? false)}
    </div>;
}

export const StringOperationList = [
    {
        operation: "concat",
        description: "Concatenate two strings together",
        component: (parameters: [Value<"string"> | Variable, Value<"string"> | Variable], inUse: boolean) =>
            <div className="flex flex-row items-center justify-center gap-2">
                <ParameterComponent types={["string"]} value={parameters[0]} inUse={inUse} />
                <span className="leading-none">+</span>
                <ParameterComponent types={["string"]} value={parameters[1]} inUse={inUse} />
            </div>
    },
    {
        operation: "substring",
        description: "Get a portion of a string",
        component: (parameters: [Value<"string"> | Variable, Value<"number"> | Variable, Value<"number"> | Variable], inUse: boolean) =>
            <div className="flex flex-row items-center justify-center gap-2">
                <ParameterComponent types={["string"]} value={parameters[0]} inUse={inUse} />
                <span className="leading-none">[</span>
                <ParameterComponent types={["number"]} value={parameters[1]} inUse={inUse} />
                <span className="leading-none">:</span>
                <ParameterComponent types={["number"]} value={parameters[2]} inUse={inUse} />
                <span className="leading-none">]</span>
            </div>
    },
    {
        operation: "toString",
        description: "Convert a value to a string",
        component: (parameters: [Value<"number"> | Value<"boolean"> | Variable], inUse: boolean) =>
            <div className="flex flex-row items-center justify-center">
                <ParameterComponent types={["number", "boolean"]} value={parameters[0]} inUse={inUse} />
            </div>
    }
] as const;
