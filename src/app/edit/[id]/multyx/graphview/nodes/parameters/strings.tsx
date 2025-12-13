import { Value } from "@edit/reducer/types";

// circular, but it's fine
import { ValueComponent } from "./values";
import { NumberValueComponent } from "./numbers";

export function StringValueComponent({ value }: { value: Value<"string"> }) {
    if(value.isLiteral == true) return <div className="flex flex-row items-center justify-center p-2">
        <input type="text" value={value.value} />
    </div>

    const operation = StringOperationList.find(o => o.operation == value.operation);
    if(!operation) return null;
    const component = operation?.component as (parameters: Value[]) => React.ReactNode;
    return <div className="flex flex-row items-center justify-center p-2">
        {component(value.parameters as Parameters<typeof component>[0])}
    </div>
}

export const StringOperationList = [
    {
        operation: "concat",
        description: "Concatenate two strings together",
        component: (parameters: [Value<"string">, Value<"string">]) =>
            <div className="flex flex-row items-center justify-center p-2">
                <StringValueComponent value={parameters[0]} />
                <span>+</span>
                <StringValueComponent value={parameters[1]} />
            </div>
    },
    {
        operation: "substring",
        description: "Get a portion of a string",
        component: (parameters: [Value<"string">, Value<"number">, Value<"number">]) =>
            <div className="flex flex-row items-center justify-center p-2">
                <StringValueComponent value={parameters[0]} />
                <span>[</span>
                <NumberValueComponent value={parameters[1]} />
                <span>:</span>
                <NumberValueComponent value={parameters[2]} />
                <span>]</span>
            </div>
    },
    {
        operation: "toString",
        description: "Convert a value to a string",
        component: (parameters: [Value<"number"> | Value<"boolean">]) =>
            <div className="flex flex-row items-center justify-center p-2">
                <ValueComponent value={parameters[0]} />
            </div>
    }
] as const;

