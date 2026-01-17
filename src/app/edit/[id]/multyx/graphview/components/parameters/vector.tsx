import { OperationVariants, ValueParameterInfo, type Value } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";
import { getOperationParameterTypes } from "@edit/workflow/utils";

import { ParameterComponent } from "./parameter";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white w-min rounded-full p-px border-2 border-black/20";

export function VectorTemplateComponent({ label }: { label?: React.ReactNode }) {
    return <div className={`${baseShape} ${ValueParameterInfo.vector.bgColor} text-lg px-2 py-1`}>
        <span>{label ?? "Vector"}</span>
    </div>;
}

function VectorInput({ value, highlighted, size }: { value: Value<"vector">, highlighted?: boolean, size?: "sm" | "md" }) {
    if(value.isLiteral == false) return null;

    const val = value.value as { x: number, y: number };

    return <div className={`p-px rounded-full ${baseShape} ${ValueParameterInfo.vector.bgColorDark} border-2 ${highlighted ? "border-white" : "border-black/20"} px-2 gap-1`}>
        <span className={`${size === "sm" ? "text-[10px]" : "text-xs"} opacity-70`}>X</span>
        <input
            key={`x-${val.x}`}
            type="text"
            className={`min-w-10 ${size === "sm" ? "h-6 text-sm" : "h-8 text-xl"} rounded-full border-none field-sizing-content text-center leading-none bg-black/10 text-white outline-none`}
            defaultValue={val.x.toString()}
            onBlur={e => val.x = parseFloat(e.target.value)}
        />
        <span className={`${size === "sm" ? "text-[10px]" : "text-xs"} opacity-70 pl-2`}>Y</span>
        <input
            key={`y-${val.y}`}
            type="text"
            className={`min-w-10 ${size === "sm" ? "h-6 text-sm" : "h-8 text-xl"} rounded-full border-none field-sizing-content text-center leading-none bg-black/10 text-white outline-none`}
            defaultValue={val.y.toString()}
            onBlur={e => val.y = parseFloat(e.target.value)}
        />
    </div>
}

export function VectorValueComponent({ value, inUse, ownerNodeId, hostWorkflowNodeId, highlighted, size }: { value: Value<"vector">, inUse?: boolean, ownerNodeId?: string, hostWorkflowNodeId?: string, highlighted?: boolean, size?: "sm" | "md" }) {
    const { state } = useEditor();
    
    if(value.isLiteral == true) {
        return <VectorInput value={value} highlighted={highlighted} size={size} />;
    }

    const operation = OperationVariants.vector.find(o => o.operation == value.operation);
    if(!operation) return null;

    return <div className={`${baseShape} ${ValueParameterInfo.vector.bgColor} ${highlighted ? "border-white" : "border-black/20"} ${size === "sm" ? "text-xs px-1 py-0.5" : "text-lg px-2 py-1"}`}>
        <div className="flex items-center gap-2">
            {operation.visibleString.map((label, index) => {
                if(typeof label === "string") return <span key={index} className="px-1">{label}</span>;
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

