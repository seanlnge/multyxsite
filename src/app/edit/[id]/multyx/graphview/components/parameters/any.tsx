import { type Value, ValueParameterInfo } from "@edit/reducer/types";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white w-min rounded-full p-px border-2 border-black/20";

export function AnyValueComponent({ value, highlighted, size }: { value: Value<"any">, highlighted?: boolean, size?: "sm" | "md" }) {
    if(!value.isLiteral) return null;
    return <div className={`${baseShape} ${ValueParameterInfo.any.bgColor} ${highlighted ? "border-white" : "border-black/20"} ${size === "sm" ? "text-xs px-1 py-0.5" : "text-lg px-2 py-1"}`}>
        <span>Any</span>
        {value.value}
    </div>
}