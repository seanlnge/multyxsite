import { ValueParameterInfo, ValueType, type Value, type Variable } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";
import { findWorkflowNode } from "@edit/workflow/ast";
import { variableName } from "@edit/utils";
import { useEffect, useMemo, useState } from "react";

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
    const canOpenPopover = Boolean(variable.isSpawn) && !isPlaceholder;

    const meta = useMemo(() => {
        const head = workflowHeadId ? state.nodes[workflowHeadId] : undefined;
        if (!head || head.nodeType !== "workflow") return null;
        const loc = findWorkflowNode(head, variable.ownerNodeId);
        const owner = loc?.node;
        const info = owner?.variables?.[variable.variableId];
        if (info) return info;

        // Basis-owned variable (e.g. describe->function uses ownerNodeId=functionNodeId).
        const basis = state.nodes[variable.ownerNodeId];
        if (basis && basis.nodeType === "function") {
            return { name: basis.node.name ?? "Function", type: "function" as const };
        }
        return null;
    }, [state.nodes, variable.ownerNodeId, variable.variableId, workflowHeadId]);

    const varType = meta?.type ?? expectedType ?? "any";
    const bg = ValueParameterInfo[varType]?.bgColor ?? ValueParameterInfo.any.bgColor;
    const label = meta?.name ?? (isPlaceholder ? "variable" : "var");

    const [draftName, setDraftName] = useState(label);

    const isBasisFunctionOwner = state.nodes[variable.ownerNodeId]?.nodeType === "function";
    const canPersist = workflowHeadId && !isPlaceholder && meta;
    const canPickType = acceptsAny && canPersist && !isBasisFunctionOwner;
    const [typeMenuOpen, setTypeMenuOpen] = useState(false);

    useEffect(() => {
        if (typeMenuOpen) return;
        setDraftName(label);
    }, [label, typeMenuOpen]);

    const persistName = (nextRaw: string) => {
        if (!canPersist) return;
        if (!workflowHeadId) return;
        const next = variableName(nextRaw.trim());
        if (!next) return; // don't allow empty/invalid names
        if (isBasisFunctionOwner) {
            editor.updateNode(variable.ownerNodeId, { node: { name: next } });
            return;
        }

        const head = workflowHeadId ? state.nodes[workflowHeadId] : undefined;
        if (!head || head.nodeType !== "workflow") return;
        const loc = findWorkflowNode(head, variable.ownerNodeId);
        const owner = loc?.node;
        const info = owner?.variables?.[variable.variableId];
        if (!owner || !info) return;
        info.name = next;
        editor.updateNode(workflowHeadId, {});
    };

    const persistType = (nextType: Value["type"]) => {
        if (!canPersist) return;
        if (isBasisFunctionOwner) return; // fixed type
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

    const pill = (() => {
        const shape = ValueParameterInfo[varType]?.shape ?? ValueParameterInfo.any.shape;

        const onClick = (e: React.MouseEvent) => {
            e.stopPropagation();
            if (!canOpenPopover) return;
            setTypeMenuOpen((prev) => !prev);
        };

        // Hex tokens need a wrapper "border" + inner clipped body to look right (same as object/team pills).
        if (shape === "hex") {
            const wrapperClip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" } as const;
            const innerClip = { clipPath: "polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)" } as const;

            return (
                <div
                    className={[
                        "p-[2px]",
                        isPlaceholder ? "bg-slate-900/70 opacity-80" : "bg-slate-900",
                        canOpenPopover ? "cursor-pointer" : "cursor-default",
                    ].join(" ")}
                    style={wrapperClip}
                    onClick={onClick}
                >
                    <div
                        className={[
                            bg,
                            "inline-flex items-center gap-2",
                            "font-mono text-nowrap text-white w-min text-lg px-2 py-1",
                        ].join(" ")}
                        style={innerClip}
                    >
                        <span className="font-semibold">{draftName ?? label}</span>
                    </div>
                </div>
            );
        }

        const rounding = shape === "round" ? "rounded-full" : "rounded-sm";
        return (
            <div
                className={[
                    "inline-flex items-center gap-2",
                    bg,
                    "font-mono text-nowrap text-white w-min text-lg px-2 py-1",
                    rounding,
                    "border-2 border-slate-900",
                    isPlaceholder ? "border-dashed opacity-80" : "",
                    canOpenPopover ? "cursor-pointer" : "cursor-default",
                ].filter(Boolean).join(" ")}
                onClick={onClick}
            >
                <span className="font-semibold">{draftName ?? label}</span>
            </div>
        );
    })();

    return (
        <Popover
            open={typeMenuOpen}
            onOpenChange={(open) => {
                if (!canOpenPopover) {
                    // Prevent opening for non-spawn variables.
                    if (!open) setTypeMenuOpen(false);
                    return;
                }
                setTypeMenuOpen(open);
            }}
        >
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
                                {ValueType.map((t) => (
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