import { OperationVariants, ValueParameterInfo, type Value } from "@edit/reducer/types";
import { useState } from "react";
import { useEditor } from "@edit/reducer/provider";
import { getOperationParameterTypes } from "@edit/workflow/utils";

import { ParameterComponent } from "./parameter";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white w-min text-lg rounded-full p-px border-2 border-black/20";

export function BooleanTemplateComponent({ label }: { label?: React.ReactNode }) {
    return <div className={`${baseShape} ${ValueParameterInfo.boolean.bgColor}`}>
        <span>{label ?? "Boolean"}</span>
    </div>;
}

function BooleanInput({ value, highlighted }: { value: Value<"boolean">, highlighted?: boolean }) {
    const [currentValue, setCurrentValue] = useState(value.isLiteral ? value.value : null);

    if(value.isLiteral == false) return null;

    const toggle = () => {
        const newValue = !currentValue;
        setCurrentValue(newValue);
        value.value = newValue;
    };

    return <div className="flex flex-row items-center justify-center">
        <button
            type="button"
            className={`px-2 py-px min-w-12 rounded-full border-2 ${highlighted ? "border-white" : "border-black/20"} text-center font-medium ${ValueParameterInfo.boolean.bgColorDark} text-white`}
            onClick={toggle}
        >
            {currentValue ? "true" : "false"}
        </button>
    </div>
}

export function BooleanValueComponent({ value, inUse, ownerNodeId, hostWorkflowNodeId, highlighted }: { value: Value<"boolean">, inUse?: boolean, ownerNodeId?: string, hostWorkflowNodeId?: string, highlighted?: boolean }) {
    const { state } = useEditor();
    
    if(value.isLiteral == true) {
        return <BooleanInput key={value.value ? "true" : "false"} value={value} highlighted={highlighted} />;
    }

    const operation = OperationVariants.boolean.find(o => o.operation == value.operation);
    if(!operation) return null;

    return <div className={`${baseShape} ${ValueParameterInfo.boolean.bgColor} ${highlighted ? "border-white" : "border-black/20"}`}>
        <div className="flex items-center gap-2">
            {operation.visibleString.map((label, index) => {
                if(typeof label === "string") return <span key={index}>{label}</span>;
                const parameter = operation.parameters[label];
                if(parameter === undefined) return null;

                const types = getOperationParameterTypes(
                    operation,
                    value.parameters,
                    label,
                    state,
                    ownerNodeId
                );

                return <ParameterComponent
                    key={index}
                    types={types}
                    value={value.parameters[label]!}
                    inUse={inUse}
                    ownerNodeId={ownerNodeId}
                    hostWorkflowNodeId={hostWorkflowNodeId}
                />
            })}
        </div>
    </div>;
}
