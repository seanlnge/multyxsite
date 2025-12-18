import { type Value, type Variable } from "@edit/reducer/types";

import { StringValueComponent, StringOperationList } from "./strings";
import { NumberValueComponent, NumberOperationList } from "./numbers";
import { BooleanValueComponent, BooleanOperationList } from "./booleans";
import { PlayerValueComponent } from "./player";
import { AgentValueComponent } from "./agent";
import { TeamValueComponent } from "./team";
import { ObjectValueComponent } from "./object";
import { ValueOwnerProvider } from "./valueowner";
import { VariableComponent } from "./variable";

/**
 * Legacy wrapper kept for compatibility while call sites are migrated to `ParameterComponent`.
 * Prefer `ParameterComponent` for type-aware slot validation + drag/drop.
 */
export function ValueComponent({
    value,
    inUse,
    ownerNodeId,
}: {
    value?: Value | Variable;
    inUse?: boolean;
    ownerNodeId?: string;
}) {
    if (!value) return null;
    return (
        <ValueOwnerProvider ownerNodeId={ownerNodeId}>
            {value.nodeType === "variable" ? <VariableComponent variable={value} ownerNodeId={ownerNodeId} /> : null}
            {value.nodeType === "value" && value.type == "string" ? <StringValueComponent value={value as Value<"string">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "number" ? <NumberValueComponent value={value as Value<"number">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "boolean" ? <BooleanValueComponent value={value as Value<"boolean">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "player" ? <PlayerValueComponent value={value as Value<"player">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "agent" ? <AgentValueComponent value={value as Value<"agent">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "team" ? <TeamValueComponent value={value as Value<"team">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "object" ? <ObjectValueComponent value={value as Value<"object">} inUse={inUse} /> : null}
        </ValueOwnerProvider>
    );
}

export const ValueOperationList = [
    ...StringOperationList,
    ...NumberOperationList,
    ...BooleanOperationList,
] as const;


