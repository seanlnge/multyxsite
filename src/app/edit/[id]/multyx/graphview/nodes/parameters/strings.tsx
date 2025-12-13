import { Value } from "@edit/reducer/types";

// circular, but it's fine
import { ValueComponent } from "./values";
import { NumberValueComponent } from "./numbers";

function StringInput({ value }: { value: Value<"string"> }) {
    if(value.isLiteral == false) return null;

    return <div className="flex flex-row items-center justify-center">
        <input
            type="text"
            className="p-1 min-w-8 field-sizing-content h-8 rounded-full border border-red-200 bg-red-400 text-center"
            defaultValue={value.value}
            onBlur={e => value.value = e.target.value}
        />
    </div>
}

export function StringValueComponent({ value }: { value: Value<"string"> }) {
    if(value.isLiteral == true) return <StringInput value={value} />

    const operation = StringOperationList.find(o => o.operation == value.operation);
    if(!operation) return null;
    const component = operation?.component as (parameters: Value[]) => React.ReactNode;
    return <div className="flex flex-row items-center justify-center border border-red-200 bg-red-400 p-0.5 rounded-full">
        {component(value.parameters as Parameters<typeof component>[0])}
    </div>
}

export const StringOperationList = [
    {
        operation: "concat",
        description: "Concatenate two strings together",
        component: (parameters: [Value<"string">, Value<"string">]) =>
            <div className="flex flex-row items-center justify-center gap-2">
                <StringValueComponent value={parameters[0]} />
                <span className="leading-none">+</span>
                <StringValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "substring",
        description: "Get a portion of a string",
        component: (parameters: [Value<"string">, Value<"number">, Value<"number">]) =>
            <div className="flex flex-row items-center justify-center gap-2">
                <StringValueComponent value={parameters[0]} />
                <span className="leading-none">[</span>
                <NumberValueComponent value={parameters[1]} />
                <span className="leading-none">:</span>
                <NumberValueComponent value={parameters[2]} />
                <span className="leading-none">]</span>
            </div>
    },
    {
        operation: "toString",
        description: "Convert a value to a string",
        component: (parameters: [Value<"number"> | Value<"boolean">]) =>
            <div className="flex flex-row items-center justify-center">
                <ValueComponent value={parameters[0]} />
            </div>
    }
] as const;
