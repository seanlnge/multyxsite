import { OperationVariants, ValueParameterInfo, type Value } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";
import { getOperationParameterTypes } from "@edit/workflow/utils";

import { ParameterComponent } from "./parameter";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white w-min text-lg rounded-full p-px border-2 border-black/20";

export function NumberTemplateComponent({ label }: { label?: React.ReactNode }) {
    return <div className={`${baseShape} ${ValueParameterInfo.number.bgColor}`}>
        <span>{label ?? "Number"}</span>
    </div>;
}

function NumberInput({ value, highlighted }: { value: Value<"number">, highlighted?: boolean }) {
    if(value.isLiteral == false) return null;

    return <div className={`p-px rounded-full ${ValueParameterInfo.number.bgColorDark} border-2 ${highlighted ? "border-white" : "border-black/20"} flex items-center`}>
        <input
            key={value.value}
            type="text"
            className="min-w-10 h-8 text-xl border-none field-sizing-content text-center leading-none"
            defaultValue={value.value.toString()}
            onBlur={e => value.value = parseFloat(e.target.value)}
        />
    </div>
}

export function NumberValueComponent({ value, inUse, ownerNodeId, hostWorkflowNodeId, highlighted }: { value: Value<"number">, inUse?: boolean, ownerNodeId?: string, hostWorkflowNodeId?: string, highlighted?: boolean }) {
    const { state } = useEditor();
    
    if(value.isLiteral == true) {
        return <NumberInput value={value} highlighted={highlighted} />;
    }

    const operation = OperationVariants.number.find(o => o.operation == value.operation);
    if(!operation) return null;

    return <div className={`${baseShape} ${ValueParameterInfo.number.bgColor} ${highlighted ? "border-white" : "border-black/20"}`}>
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