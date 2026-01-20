import { OperationVariants, ValueParameterInfo, type Value } from "@edit/reducer/types";
import { useEffect, useState } from "react";
import { useEditor } from "@edit/reducer/provider";
import { getOperationParameterTypes } from "@edit/workflow/utils";

import { ParameterComponent } from "./parameter";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white w-min rounded-full p-px border-2 border-black/20";

export function BooleanTemplateComponent({ label }: { label?: React.ReactNode }) {
    return <div className={`${baseShape} ${ValueParameterInfo.boolean.bgColor} text-lg`}>
        <span>{label ?? "Boolean"}</span>
    </div>;
}

function BooleanInput({ value, highlighted, size }: { value: Value<"boolean">, highlighted?: boolean, size?: "sm" | "md" }) {
    const literalValue = value.isLiteral ? value.value : null;
    const [currentValue, setCurrentValue] = useState<boolean | null>(literalValue);
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        setHydrated(true);
    }, []);

    useEffect(() => {
        setCurrentValue(literalValue);
    }, [literalValue]);

    if(value.isLiteral == false) return null;

    const toggle = () => {
        const newValue = !currentValue;
        setCurrentValue(newValue);
        value.value = newValue;
    };

    return <div className="flex flex-row items-center justify-center">
        <button
            type="button"
            className={`px-2 py-px ${size === "sm" ? "min-w-8 text-xs" : "min-w-12 text-lg"} rounded-full border-2 ${highlighted ? "border-white" : "border-black/20"} text-center font-medium ${ValueParameterInfo.boolean.bgColorDark} text-white`}
            onClick={toggle}
        >
            {hydrated ? (currentValue ? "true" : "false") : "..."}
        </button>
    </div>
}

export function BooleanValueComponent({ value, inUse, ownerNodeId, hostWorkflowNodeId, highlighted, size }: { value: Value<"boolean">, inUse?: boolean, ownerNodeId?: string, hostWorkflowNodeId?: string, highlighted?: boolean, size?: "sm" | "md" }) {
    const { state } = useEditor();
    
    if(value.isLiteral == true) {
        return <BooleanInput key={value.value ? "true" : "false"} value={value} highlighted={highlighted} size={size} />;
    }

    const operation = OperationVariants.boolean.find(o => o.operation == value.operation);
    if(!operation) return null;

    return <div className={`${baseShape} ${ValueParameterInfo.boolean.bgColor} ${highlighted ? "border-white" : "border-black/20"} ${size === "sm" ? "text-xs px-1 py-0.5" : "text-lg px-2 py-1"}`}>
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
                    size={size}
                />
            })}
        </div>
    </div>;
}
