import { ValueParameterInfo, type Value, type Variable } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";
import { findWorkflowNode } from "@edit/workflow/ast";
import { variableName } from "@edit/utils";
import { useEffect, useMemo, useRef, useState } from "react";

import { Popover, PopoverAnchor, PopoverContent } from "~/app/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from "~/app/components/ui/command";

export function VariableComponent({
    variable,
    ownerNodeId,
    expectedType,
    acceptsAny
}: {
    variable?: Variable;
    ownerNodeId?: string;
    expectedType?: Value["type"];
    acceptsAny?: boolean;
}) {
    if(!variable) return null;

    const { state, editor } = useEditor();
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
    const bg = ValueParameterInfo[varType]?.bgColor ?? ValueParameterInfo.any.bgColor;
    const label = meta?.name ?? (isPlaceholder ? "variable" : "var");

    const [draftName, setDraftName] = useState(label);
    const ignoreNextBlurRef = useRef(false);

    const canPersist = workflowHeadId && !isPlaceholder && meta;
    const canPickType = acceptsAny && canPersist;
    const [typeMenuOpen, setTypeMenuOpen] = useState(false);

    useEffect(() => {
        if (typeMenuOpen) return;
        setDraftName(label);
    }, [label, typeMenuOpen]);


    const persistName = (nextRaw: string) => {
        if (!canPersist) return;
        if (!workflowHeadId) return;
        const head = workflowHeadId ? state.nodes[workflowHeadId] : undefined;
        if (!head || head.nodeType !== "workflow") return;

        const loc = findWorkflowNode(head, variable.ownerNodeId);
        const owner = loc?.node;
        const info = owner?.variables?.[variable.variableId];
        if (!owner || !info) return;

        const next = variableName(nextRaw.trim());
        if (!next) return; // don't allow empty/invalid names

        info.name = next;
        editor.updateNode(workflowHeadId, {});
    };

    const persistType = (nextType: Value["type"]) => {
        if (!canPersist) return;
        if (!workflowHeadId) return;
        const head = workflowHeadId ? state.nodes[workflowHeadId] : undefined;
        if (!head || head.nodeType !== "workflow") return;

        const loc = findWorkflowNode(head, variable.ownerNodeId);
        const owner = loc?.node;
        const info = owner?.variables?.[variable.variableId];
        if (!owner || !info) return;

        info.type = nextType;
        editor.updateNode(workflowHeadId, {});
    };

    const onStartEdit = () => {
        if (isPlaceholder) return;
        // Click opens the popover. Name editing lives inside the popover (top section).
        setTypeMenuOpen(true);
    };

    const allowedTypeOptions: Value["type"][] = ["any", "string", "number", "boolean"];

    const pill = (
        <div
            className={`inline-flex items-center gap-2 ${bg} font-mono text-nowrap text-white w-min text-lg rounded-full px-2 py-1 border-2 border-slate-900 ${isPlaceholder ? "border-dashed opacity-80" : ""}`}
            onClick={(e) => {
                e.stopPropagation();
                onStartEdit();
            }}
        >
            <span className="font-semibold">{draftName ?? label}</span>
        </div>
    );

    return (
        <Popover open={typeMenuOpen} onOpenChange={setTypeMenuOpen}>
            <PopoverAnchor asChild>{pill}</PopoverAnchor>
            <PopoverContent
                className="p-0 w-64 dark:bg-m-black dark:text-m-white dark:border-m-white/20"
                align="start"
                sideOffset={6}
                onOpenAutoFocus={(e) => {
                    // Keep focus on the variable-name input; user can click into the combobox if desired.
                    e.preventDefault();
                }}
            >
                <div className="px-3 py-2 border-b border-slate-900/30 dark:border-m-white/15">
                    <div className="text-xs font-semibold opacity-80 mb-1">Name</div>
                    <input
                        className="w-full bg-transparent outline-hidden text-sm font-mono px-2 py-1 rounded-md border border-slate-900/25 focus:border-slate-900/60 dark:border-m-white/15 dark:focus:border-m-white/35"
                        disabled={!canPersist}
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onBlur={() => persistName(draftName)}
                    />
                </div>

                {canPickType ? (
                    <Command className="dark:bg-m-black dark:text-m-white">
                        <CommandList className="max-h-[220px]">
                            <CommandEmpty>No matches.</CommandEmpty>
                            <CommandGroup heading="Variable type">
                                {allowedTypeOptions.map((t) => (
                                    <CommandItem
                                        key={t}
                                        value={t}
                                        className="dark:text-m-white"
                                        onSelect={() => {
                                            persistType(t);
                                            setTypeMenuOpen(false);
                                        }}
                                    >
                                        {t}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                ) : null}
            </PopoverContent>
        </Popover>
    );
}