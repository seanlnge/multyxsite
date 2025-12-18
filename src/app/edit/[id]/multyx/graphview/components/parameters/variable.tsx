import { ValueParameterInfo, type Value, type Variable } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";
import { findWorkflowNode } from "@edit/workflow/ast";
import { useMemo } from "react";

export function VariableComponent({
    variable,
    ownerNodeId,
    expectedType,
}: {
    variable?: Variable;
    ownerNodeId?: string;
    expectedType?: Value["type"];
}) {
    if(!variable) return null;

    const { state } = useEditor();
    const workflowHeadId = ownerNodeId;

    const isPlaceholder = variable.ownerNodeId === "" && variable.variableId === "";

    const meta = useMemo(() => {
        const head = workflowHeadId ? state.nodes[workflowHeadId] : undefined;
        if (!head || head.nodeType !== "workflow") return null;
        const loc = findWorkflowNode(head, variable.ownerNodeId);
        const owner = loc?.node;
        const info = owner?.variables?.[variable.variableId];
        if (!info) return null;
        return info;
    }, [state.nodes, variable.ownerNodeId, variable.variableId, workflowHeadId]);

    const varType = meta?.type ?? expectedType ?? "any";
    const ring = ValueParameterInfo[varType]?.color ?? "ring-zinc-300";
    const border = ring.replace(/^ring-/, "border-");
    const label = meta?.name ?? (isPlaceholder ? "variable" : "var");

    return (
        <div
            className={`inline-flex items-center gap-2 bg-slate-700 font-mono text-nowrap text-white w-min text-lg rounded-full px-2 py-1 border-2 ${border} ${isPlaceholder ? "border-dashed opacity-80" : ""}`}
        >
            <span className="font-semibold">{label}</span>
        </div>
    );
}