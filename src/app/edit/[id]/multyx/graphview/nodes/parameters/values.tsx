import { Value } from "@edit/reducer/types";

import { StringValueComponent, StringOperationList } from "./strings";
import { NumberValueComponent, NumberOperationList } from "./numbers";
import { BooleanValueComponent, BooleanOperationList } from "./booleans";
import { ValueOwnerProvider } from "./valueowner";

export function ValueComponent({ value, inUse, ownerNodeId }: { value: Value, inUse?: boolean; ownerNodeId?: string }) {
    return (
        <ValueOwnerProvider ownerNodeId={ownerNodeId}>
            {value.type == "string" ? <StringValueComponent value={value as Value<"string">} inUse={inUse} /> : null}
            {value.type == "number" ? <NumberValueComponent value={value as Value<"number">} inUse={inUse} /> : null}
            {value.type == "boolean" ? <BooleanValueComponent value={value as Value<"boolean">} inUse={inUse} /> : null}
        </ValueOwnerProvider>
    );
}

export const ValueOperationList = [
    ...StringOperationList,
    ...NumberOperationList,
    ...BooleanOperationList,
] as const;