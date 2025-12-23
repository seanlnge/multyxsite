import { type Value, type Variable } from "@edit/reducer/types";

import { StringValueComponent } from "./strings";
import { NumberValueComponent } from "./numbers";
import { BooleanValueComponent } from "./booleans";
import { PlayerValueComponent } from "./player";
import { AgentValueComponent } from "./agent";
import { TeamValueComponent } from "./team";
import { TemplateValueComponent } from "./template";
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
    hostWorkflowNodeId,
}: {
    value?: Value | Variable;
    inUse?: boolean;
    ownerNodeId?: string;
    hostWorkflowNodeId?: string;
}) {
    if (!value) return null;
    return (
        <ValueOwnerProvider ownerNodeId={ownerNodeId}>
            {value.nodeType === "variable" ? <VariableComponent variable={value} ownerNodeId={ownerNodeId} /> : null}
            {value.nodeType === "value" && value.type == "string" ? <StringValueComponent value={value as Value<"string">} inUse={inUse} ownerNodeId={ownerNodeId} hostWorkflowNodeId={hostWorkflowNodeId} /> : null}
            {value.nodeType === "value" && value.type == "number" ? <NumberValueComponent value={value as Value<"number">} inUse={inUse} ownerNodeId={ownerNodeId} hostWorkflowNodeId={hostWorkflowNodeId} /> : null}
            {value.nodeType === "value" && value.type == "boolean" ? <BooleanValueComponent value={value as Value<"boolean">} inUse={inUse} ownerNodeId={ownerNodeId} hostWorkflowNodeId={hostWorkflowNodeId} /> : null}
            {value.nodeType === "value" && value.type == "player" ? <PlayerValueComponent value={value as Value<"player">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "agent" ? <AgentValueComponent value={value as Value<"agent">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "team" ? <TeamValueComponent value={value as Value<"team">} inUse={inUse} /> : null}
            {value.nodeType === "value" && value.type == "template" ? <TemplateValueComponent value={value as Value<"template">} inUse={inUse} /> : null}
        </ValueOwnerProvider>
    );
}


