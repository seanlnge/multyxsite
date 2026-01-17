import { OperationVariants, ValueParameterInfo, type Value } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";
import { getOperationParameterTypes } from "@edit/workflow/utils";

import { ParameterComponent } from "./parameter";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white w-min rounded-full p-px border-2 border-black/20";

export function NumberTemplateComponent({ label }: { label?: React.ReactNode }) {
    return <div className={`${baseShape} ${ValueParameterInfo.number.bgColor} text-lg px-2 py-1`}>
        <span>{label ?? "Number"}</span>
    </div>;
}

function NumberInput({ value, highlighted, size }: { value: Value<"number">, highlighted?: boolean, size?: "sm" | "md" }) {
    if(value.isLiteral == false) return null;

    return <div className={`p-px rounded-full ${ValueParameterInfo.number.bgColorDark} border-2 ${highlighted ? "border-white" : "border-black/20"} flex items-center`}>
        <input
            key={value.value}
            type="text"
            className={`${size === "sm" ? "min-w-6 px-1 h-6 text-sm" : "min-w-10 h-8 text-xl"} border-none field-sizing-content text-center leading-none`}
            defaultValue={value.value.toString()}
            onBlur={e => value.value = parseFloat(e.target.value)}
        />
    </div>
}

export function NumberValueComponent({ value, inUse, ownerNodeId, hostWorkflowNodeId, highlighted, size }: { value: Value<"number">, inUse?: boolean, ownerNodeId?: string, hostWorkflowNodeId?: string, highlighted?: boolean, size?: "sm" | "md" }) {
    const { state } = useEditor();
    
    if(value.isLiteral == true) {
        return <NumberInput value={value} highlighted={highlighted} size={size} />;
    }

    const operation = OperationVariants.number.find(o => o.operation == value.operation);
    if(!operation) return null;

    return <div className={`${baseShape} ${ValueParameterInfo.number.bgColor} ${highlighted ? "border-white" : "border-black/20"} ${size === "sm" ? "text-xs px-1 py-0.5" : "text-lg px-2 py-1"}`}>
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