import { Value } from "../../../reducer/types";

export function ListValueComponent({ value, inUse }: { value: Value<"list">, inUse?: boolean }) {
    if(!value.isLiteral) return null;
    return <div className="inline-flex items-center justify-center font-mono text-nowrap text-white w-min text-lg rounded-full p-px border-2 border-black/20">
        <span>List</span>
        {value.value}
    </div>;
}