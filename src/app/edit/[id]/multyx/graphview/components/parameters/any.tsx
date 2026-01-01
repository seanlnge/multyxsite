import { type Value, ValueParameterInfo } from "@edit/reducer/types";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white w-min text-lg rounded-full p-px border-2 border-black/20";

export function AnyValueComponent({ value, inUse, highlighted }: { value: Value<"any">, inUse?: boolean, highlighted?: boolean }) {
    if(!value.isLiteral) return null;
    return <div className={`${baseShape} ${ValueParameterInfo.any.bgColor} ${highlighted ? "border-white" : "border-black/20"}`}>
        <span>Any</span>
        {value.value}
    </div>
}