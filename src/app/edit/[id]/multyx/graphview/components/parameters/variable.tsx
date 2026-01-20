import { ValueParameterInfo, ValueType, type Variable, type ParameterType, type ListValueType } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";
import { variableName } from "@edit/utils";
import { useEffect, useMemo, useState } from "react";
import { getVariableMetadata, getSpawnVariableAllowedTypes } from "@edit/workflow/utils";

function isListValueType(t: ParameterType): t is ListValueType {
    return typeof t === "object" && t !== null && "nodeType" in t && t.nodeType === "list";
}

function getTypeInfo(t: ParameterType): { bgColor: string; shape: "square" | "hex" | "round" } {
    if (typeof t === "string") {
        const info = ValueParameterInfo[t];
        return info ? { bgColor: info.bgColor, shape: info.shape } : { bgColor: ValueParameterInfo.any.bgColor, shape: ValueParameterInfo.any.shape };
    }
    // For ListValueType, use square shape (lists are typically square)
    return { bgColor: "bg-amber-400", shape: "square" };
}

import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from "~/app/components/ui/command";
import { BasisFieldMenu } from "./fields";
import { ChevronDown } from "lucide-react";

function TypeSelector({
    currentType,
    allowed,
    onSelect,
    variable,
}: {
    currentType: ParameterType;
    allowed: ParameterType[] | null;
    onSelect: (t: ParameterType) => void;
    variable: Variable;
}) {
    const [open, setOpen] = useState(false);
    const typeName = typeof currentType === "string" ? currentType : "list";

    const availablePrimitives = (variable.isSpawn && allowed && !allowed.some(t => typeof t === "string" && t === "any")
        ? allowed.filter((t): t is ValueType => typeof t === "string")
        : [...ValueType]
    ) as (ValueType | "list")[];

    // Determine if "list" is an allowed choice here.
    const listAllowed = allowed === null || (allowed && (
        allowed.some(t => typeof t === "string" && t === "any") ||
        allowed.some(t => typeof t === "object" && t !== null && "nodeType" in t && t.nodeType === "list")
    ));

    const options = [...availablePrimitives];
    if (listAllowed && !options.includes("list")) {
        options.push("list");
    }

    return (
        <div className="inline-flex items-center gap-1">
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <div
                        className={[
                            "inline-flex items-center gap-1 px-2 py-1 rounded-sm",
                            "bg-white/20 text-slate-100 text-xs font-mono",
                            "hover:underline hover:bg-white/30",
                            "cursor-pointer transition-colors",
                        ].join(" ")}
                    >
                        <span>{typeName}</span>
                        <ChevronDown className="w-3 h-3" />
                    </div>
                </PopoverTrigger>
                <PopoverContent
                    className="p-0 w-48 dark:bg-m-black dark:text-m-white dark:border-m-white/20"
                    align="start"
                    sideOffset={4}
                >
                    <Command className="dark:bg-m-black dark:text-m-white">
                        <CommandList className="max-h-[220px]">
                            <CommandEmpty>No matches.</CommandEmpty>
                            <CommandGroup heading="Variable type">
                                {options.map((t) => (
                                    <CommandItem
                                        key={t as string}
                                        value={t as string}
                                        className="dark:text-m-white"
                                        onSelect={() => {
                                            if (t === "list") {
                                                onSelect({ nodeType: "list", itemType: "any" });
                                            } else {
                                                onSelect(t as ParameterType);
                                            }
                                            setOpen(false);
                                        }}
                                    >
                                        {t as string}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>

            {typeof currentType === "object" && currentType.nodeType === "list" && (
                <>
                    <span className="text-white/50 text-xs font-mono">of</span>
                    <TypeSelector
                        currentType={currentType.itemType}
                        allowed={allowed ? allowed.some(t => typeof t === "string" && t === "any") ? null : (allowed?.filter(t => typeof t === "object" && t.nodeType === "list") as ListValueType[])?.map(t => t.itemType) : null}
                        onSelect={(newItemType) => onSelect({ ...currentType, itemType: newItemType })}
                        variable={variable}
                    />
                </>
            )}
        </div>
    );
}

export function VariableComponent({
    variable,
    ownerNodeId,
    expectedType,
    expectedTypes,
    highlighted,
    size = "md",
}: {
    variable: Variable;
    ownerNodeId?: string;
    expectedType?: ParameterType;
    expectedTypes?: ParameterType[];
    highlighted?: boolean;
    size?: "sm" | "md";
}) {
    const { state, editor } = useEditor();
    const workflowHeadId = ownerNodeId;

    const isPlaceholder = variable.ownerNodeId === "" && variable.variableId === "";

    const fmtType = (t: ParameterType | null | undefined): string => {
        if (!t) return "any";
        if (typeof t === "string") return t;
        if (isListValueType(t)) return `list`;
        return "any";
    };

    const placeholderLabel = useMemo(() => {
        if (!isPlaceholder) return "";
        const types = expectedTypes && expectedTypes.length > 0 ? expectedTypes : (expectedType ? [expectedType] : []);
        const typeStr = types.length > 0 
            ? types.map(t => fmtType(t)).join("/")
            : "any";
        return typeStr;
    }, [isPlaceholder, expectedTypes, expectedType]);

    // Get the owner node (the workflow node that spawned this variable)
    const ownerNode = useMemo(() => {
        if (!variable.isSpawn || !variable.ownerNodeId) return undefined;
        const node = state.nodes[variable.ownerNodeId];
        return node?.nodeType === "workflow" ? node : undefined;
    }, [variable.isSpawn, variable.ownerNodeId, state.nodes]);

    // Get allowed types for spawn variables
    // Serialize parameters to detect changes in parameter values (not just array reference)
    const parametersKey = useMemo(() => {
        if (!ownerNode) return null;
        // Create a key from the parameters that affects type inference
        return JSON.stringify(ownerNode.parameters.map(p => {
            if (!p) return null;
            if (p.nodeType === "value") {
                return { nodeType: "value", type: p.type, isLiteral: p.isLiteral };
            }
            if (p.nodeType === "list") {
                return { nodeType: "list", itemType: p.itemType as ParameterType, isLiteral: p.isLiteral };
            }
            if (p.nodeType === "variable") {
                return { nodeType: "variable", variableId: p.variableId };
            }
            return p;
        }));
    }, [ownerNode]);

    const allowedTypes = useMemo(() => {
        if (!variable.isSpawn || !workflowHeadId) return null;
        return getSpawnVariableAllowedTypes(state, variable, workflowHeadId);
    }, [workflowHeadId, state, variable]);

    const meta = useMemo(() => {
        return getVariableMetadata(state, variable, workflowHeadId);
    }, [workflowHeadId, state, variable]);

    const info = meta?.info;
    const varType: ParameterType = info?.type ?? expectedType ?? "any";
    
    // Check if current type is allowed (for spawn variables)
    const isTypeAllowed = useMemo(() => {
        if (!variable.isSpawn || !allowedTypes || allowedTypes.length === 0) return true;
        
        // If context allows "any", then any type is allowed
        if (allowedTypes.some(t => typeof t === "string" && t === "any")) return true;

        return allowedTypes.some(allowedType => {
            if (typeof varType === "string" && typeof allowedType === "string") {
                return varType === allowedType;
            }
            if (isListValueType(varType) && isListValueType(allowedType)) {
                // If context allows list of "any", then any list is allowed
                if (typeof allowedType.itemType === "string" && allowedType.itemType === "any") return true;

                return JSON.stringify(varType) === JSON.stringify(allowedType);
            }
            return false;
        });
    }, [variable.isSpawn, allowedTypes, varType]);
    
    const typeInfo = getTypeInfo(varType);
    const bg = isPlaceholder ? "bg-white/20" : typeInfo.bgColor;
    const label = info?.name ?? (isPlaceholder ? placeholderLabel : "var");
    const containerName = meta?.containerName;

    const renderedLabel = useMemo(() => {
        if (containerName && variable.variableId !== "") {
            // If it's a basis node, it's something like "Player 1.health"
            // If it's a nested variable, it's something like "myVar.health"
            return `${containerName}.${label}`;
        }
        return label;
    }, [label, containerName, variable.variableId]);

    const [draftName, setDraftName] = useState(renderedLabel);

    const canPersist = !isPlaceholder && meta !== null;
    // Only allow type picking for spawn variables if types are available
    // If it's a spawn variable, we can pick a type if:
    // 1. Context allows "any" (unconstrained)
    // 2. There are multiple specific allowed types
    const canPickType = variable.isSpawn && canPersist && !meta.isBasis && allowedTypes !== null && (
        allowedTypes.some(t => typeof t === "string" && t === "any") ||
        allowedTypes.length > 1 ||
        allowedTypes.some(t => typeof t === "object" && t !== null && "nodeType" in t && t.nodeType === "list")
    );
    const [fieldMenuOpen, setFieldMenuOpen] = useState(false);

    const basisType = useMemo(() => {
        const cType = meta?.containerType;
        if (cType === "variable") return "variable";
        if (!varType || typeof varType !== "string") return null;
        if (["player", "team", "entity", "function", "agent"].includes(varType)) {
            return varType as "player" | "team" | "entity" | "function" | "agent";
        }
        return null;
    }, [varType, meta?.containerType]);

    const canOpenFieldPopover = !isPlaceholder && (Boolean(variable.isSpawn) || basisType !== null);

    const basisId = useMemo(() => {
        if (!basisType) return "";
        if (meta?.isBasis) return meta.containerId;
        
        // For function types, try to find the specific describe node if meta provides a containerId
        if (basisType === "function" && meta?.containerId) {
            const node = state.nodes[meta.containerId];
            if (node?.nodeType === "workflow" && node.type === "describe") return node.id;
        }

        // Fallback to find the first basis node of this type only for non-function types
        // (or if we really have no other choice, but function schemas are unique)
        const first = Object.values(state.nodes).find((n) => {
            if (basisType === "function") return n?.nodeType === "workflow" && n.type === "describe";
            return n?.nodeType === basisType;
        });
        return first?.id ?? basisType;
    }, [meta, basisType, state.nodes]);

    useEffect(() => {
        if (fieldMenuOpen) return;
        setDraftName(renderedLabel);
    }, [renderedLabel, fieldMenuOpen]);

    // Auto-fix spawn variable type if it's not allowed
    useEffect(() => {
        if (!variable.isSpawn || !meta || !allowedTypes || allowedTypes.length === 0) return;
        if (isTypeAllowed) return; // Type is already allowed

        // Find the first allowed type (or use "any" if available)
        const newType = allowedTypes.find(t => typeof t === "string" && t === "any") 
            ?? allowedTypes[0] 
            ?? "any";
        
        if (newType !== varType && meta) {
            editor.updateVariable(meta.containerId, variable.ownerNodeId, variable.variableId, { type: newType });
        }
    }, [variable.isSpawn, isTypeAllowed, allowedTypes, varType, meta, ownerNode?.id, parametersKey, variable.ownerNodeId, variable.variableId, editor]);

    const persistName = (nextRaw: string) => {
        if (!canPersist || !meta) return;
        const next = variableName(nextRaw.trim());
        if (!next) return;

        if (meta.isBasis) {
            editor.updateNode(meta.containerId, { node: { name: next } });
        } else {
            editor.updateVariable(meta.containerId, variable.ownerNodeId, variable.variableId, { name: next });
        }
    };

    const persistType = (nextType: ParameterType) => {
        if (!canPersist || !meta || meta.isBasis) return;
        // For spawn variables, validate that the type is allowed
        if (variable.isSpawn && allowedTypes) {
            const contextAcceptsAny = allowedTypes.some(t => typeof t === "string" && t === "any");
            const isAllowed = contextAcceptsAny || allowedTypes.some(allowedType => {
                if (typeof nextType === "string" && typeof allowedType === "string") {
                    return nextType === allowedType;
                }
                if (isListValueType(nextType) && isListValueType(allowedType)) {
                    // If context allows list of "any", then any list is allowed
                    if (typeof allowedType.itemType === "string" && allowedType.itemType === "any") return true;

                    return JSON.stringify(nextType) === JSON.stringify(allowedType);
                }
                return false;
            });
            if (!isAllowed) return; // Don't persist invalid types
        }
        editor.updateVariable(meta.containerId, variable.ownerNodeId, variable.variableId, { type: nextType });
    };

    const renderPill = (nameToDisplay: string) => {
        const shape = typeInfo.shape;
        const isSpawn = variable.isSpawn;

        const onClick = (e: React.MouseEvent) => {
            e.stopPropagation();
            if (!canOpenFieldPopover) return;
            setFieldMenuOpen((prev) => !prev);
        };

        const hoverClasses = isSpawn ? "hover:drop-shadow-[0_0_8px_rgba(0,0,0,0.6)] transition-all duration-300" : "";

        const spawnStyle = isSpawn ? {
            backgroundImage: `repeating-linear-gradient(
                -45deg,
                transparent,
                transparent 7px,
                rgba(0, 0, 0, 0.15) 7px,
                rgba(0, 0, 0, 0.15) 14px
            )`
        } : {};

        // Hex tokens need a wrapper "border" + inner clipped body to look right (same as object/team pills).
        if (shape === "hex") {
            const wrapperClip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" } as const;
            const innerClip = { 
                clipPath: "polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)",
                ...spawnStyle 
            } as const;

            return (
                <div className={hoverClasses}>
                    <div
                        className={[
                            "p-[2px]",
                            highlighted ? "bg-white" : (isPlaceholder ? "bg-white/20" : "bg-slate-900"),
                            canOpenFieldPopover ? "cursor-pointer" : "cursor-default",
                        ].join(" ")}
                        style={wrapperClip}
                        onClick={onClick}
                    >
                        <div
                            className={[
                                bg,
                                "inline-flex items-center gap-2",
                                "font-mono text-nowrap w-min px-2 py-1",
                                size === "sm" ? "text-xs" : "text-lg",
                                isPlaceholder ? "text-white/70 italic" : "text-white",
                            ].join(" ")}
                            style={innerClip}
                        >
                            <span className={isPlaceholder ? "" : "font-semibold"}>{nameToDisplay}</span>
                        </div>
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
                    "font-mono text-nowrap w-min px-2 py-1",
                    size === "sm" ? "text-xs" : "text-lg",
                    isPlaceholder ? "text-white/70 italic" : "text-white",
                    rounding,
                    highlighted ? "border-white" : "border-slate-900",
                    "border-2",
                    isPlaceholder ? "border-dashed" : "",
                    canOpenFieldPopover ? "cursor-pointer" : "cursor-default",
                    hoverClasses,
                ].filter(Boolean).join(" ")}
                style={spawnStyle}
                onClick={onClick}
            >
                <span className={isPlaceholder ? "" : "font-semibold"}>{nameToDisplay}</span>
            </div>
        );
    };

    return (
        <div className="inline-flex items-center gap-1">
            {canPickType && <TypeSelector currentType={varType} allowed={allowedTypes} onSelect={persistType} variable={variable} />}
            <Popover
                open={fieldMenuOpen}
                onOpenChange={(open) => {
                    if (!canOpenFieldPopover && !canPersist) {
                        // Prevent opening for non-spawn variables without basis type.
                        if (!open) setFieldMenuOpen(false);
                        return;
                    }
                    setFieldMenuOpen(open);
                }}
            >
                <PopoverAnchor asChild>
                    {renderPill(fieldMenuOpen ? draftName : renderedLabel)}
                </PopoverAnchor>
                {(canPersist || canOpenFieldPopover) && (
                    <PopoverContent
                        className="p-0 w-fit dark:bg-m-black dark:text-m-white dark:border-m-white/20 overflow-hidden"
                        align="start"
                        sideOffset={6}
                        onOpenAutoFocus={(e) => {
                            // Keep focus on the variable-name input; user can click into the combobox if desired.
                            e.preventDefault();
                        }}
                    >
                        <BasisFieldMenu 
                            basisNodeId={basisId} 
                            type={basisType ?? undefined} 
                            onDragStart={() => setFieldMenuOpen(false)}
                            variableIdPrefix={variable.variableId}
                            ownerNodeIdOverride={variable.ownerNodeId}
                            isInstance={Boolean(meta?.isBasis)}
                            name={draftName}
                            onNameChange={setDraftName}
                            onNameBlur={() => persistName(draftName)}
                            canRename={canPersist && (variable.isSpawn || meta?.isBasis)}
                        />
                    </PopoverContent>
                )}
            </Popover>
        </div>
    );
}
