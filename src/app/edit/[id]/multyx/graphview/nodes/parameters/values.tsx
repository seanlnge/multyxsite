import { ParameterValue } from "src/server/workspace/nodes/parameters/value";

export function ParameterValueComponent({ parameter }: { parameter: ParameterValue }) {
    const valueList = ParameterValueList.find(p => p.name === parameter.name) as ParameterValueListType<typeof parameter.name> | undefined;
    const innerComponent = valueList ? valueList.component(parameter) : null;

    return <div className="flex flex-row items-center justify-center border border-m-grey rounded-full">
        {innerComponent}
    </div>
}

const ParameterValueList = [
    {
        name: "addition",
        description: "Add two values together",
        component: (parameter: ParameterValue<"addition">) =>
            <div className="flex flex-row items-center justify-center p-2">
                <div>
                    <ParameterValueComponent parameter={parameter.parameters[0]} />
                </div>
                <span>+</span>
                <div>
                    <ParameterValueComponent parameter={parameter.parameters[1]} />
                </div>
            </div>
    },
    {
        name: "subtraction",
        description: "Subtract the second value from the first",
        component: (parameter: ParameterValue<"subtraction">) =>
            <div className="flex flex-row items-center justify-center p-2">
                <div>
                    <ParameterValueComponent parameter={parameter.parameters[0]} />
                </div>
                <span>-</span>
                <div>
                    <ParameterValueComponent parameter={parameter.parameters[1]} />
                </div>
            </div>
    },
    {
        name: "string",
        description: "A string value",
        component: (parameter: ParameterValue<"string">) => 
            <div className="flex flex-row items-center justify-center p-2">
                <div>
                    <input type="text" value={parameter.value} />
                </div>
            </div>  
    },
    {
        name: "number",
        description: "A number value",
        component: (parameter: ParameterValue<"number">) => 
            <div className="flex flex-row items-center justify-center p-2">
                <div>
                    <input type="number" value={parameter.value} />
                </div>
            </div>  
    },
    {
        name: "boolean",
        description: "A boolean value",
        component: (parameter: ParameterValue<"boolean">) => 
            <div className="flex flex-row items-center justify-center p-2">
                <div>
                    <input type="checkbox" checked={parameter.value} />
                </div>
            </div>
    }
] as const;

type ParameterValueListType<T extends ParameterValue["name"] = ParameterValue["name"]> = {
    name: T;
    description: string;
    component: (parameter: ParameterValue<T>) => React.ReactNode;
};