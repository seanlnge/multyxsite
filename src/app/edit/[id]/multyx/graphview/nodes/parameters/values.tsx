import { Value } from "@edit/reducer/types";

import { StringValueComponent, StringOperationList } from "./strings";
import { NumberValueComponent, NumberOperationList } from "./numbers";
import { BooleanValueComponent, BooleanOperationList } from "./booleans";

export function ValueComponent({ value }: { value: Value }) {
    if(value.type == "string") return <StringValueComponent value={value as Value<"string">} />
    if(value.type == "number") return <NumberValueComponent value={value as Value<"number">} />
    if(value.type == "boolean") return <BooleanValueComponent value={value as Value<"boolean">} />
    return null;
}

export const ValueOperationList = [
    ...StringOperationList,
    ...NumberOperationList,
    ...BooleanOperationList,
] as const;