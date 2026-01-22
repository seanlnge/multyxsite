"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Handle, Position } from "@xyflow/react";
import { Plus, Trash2, ChevronDown } from "lucide-react";

import type { WorkflowNode, ParameterType, WorkspaceNode } from "@edit/reducer/types";
import { ParameterComponent } from "../parameters/parameter";
import { useEditor } from "@edit/reducer/provider";
import { WorkflowNodeInfo, randomUUID } from "@edit/utils";
import { useDragAndDrop, useHeadDrag } from "./draganddrop";
import { getParameterTypes, createParameterDefault } from '@edit/workflow/utils';
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from "~/app/components/ui/command";

interface WorkflowNodeData {
    groupId: string;
    workflowId: string;
    node: WorkflowNode;
    onNodeClick?: (nodeId: string) => void;
    parentId?: string | null;
}

function CreateWorkflowNodeComponent({ data }: { data: WorkflowNodeData }) {
    const { node, workflowId, onNodeClick } = data;
    const { state, editor } = useEditor();

    const nodeInfo = WorkflowNodeInfo[node.type];
    const hasBodyField = useMemo(() => WorkflowNodeInfo[node.type].hasBody, [node.type]);

    const { containerRef, dropHint, dndActive, hoverBox, handlers } = useDragAndDrop({
        node,
        workflowId,
        hasBodyField,
    });
    const isHead = node.id === workflowId;
    const { handlers: headDragHandlers } = useHeadDrag({
        enabled: isHead && !dndActive,
        headId: workflowId,
        groupId: data.groupId,
    });

    const schema = useMemo(() => node.schema ?? [], [node.schema]);
    const [entityPopoverOpen, setEntityPopoverOpen] = useState(false);
    const [paramPopoverOpen, setParamPopoverOpen] = useState(false);
    const isUi = node.type === "createUi";
    const basisType = isUi ? "ui" : "entity";

    // Sync schema with parameters and variables
    useEffect(() => {
        let changed = false;
        const nextParameters = [...node.parameters];
        const nextVariables = { ...node.variables };
        const nextSchema = [...schema];

        // 0. Initialize/Sync the primary spawn variable (parameters[0])
        let baseVarId = nextParameters[0]?.nodeType === "variable" ? nextParameters[0].variableId : null;
        if (!baseVarId) {
            baseVarId = isUi ? "ui" : "obj";
            nextParameters[0] = {
                nodeType: "variable",
                ownerNodeId: node.id,
                variableId: baseVarId,
                isSpawn: true,
                isLiteral: false,
            };
            changed = true;
        }
        if (!nextVariables[baseVarId]) {
            nextVariables[baseVarId] = {
                name: isUi ? "ui" : "obj",
                type: basisType,
            };
            changed = true;
        } else if (nextVariables[baseVarId]?.type !== basisType) {
            const nextName = nextVariables[baseVarId]?.name ?? (isUi ? "ui" : "obj");
            nextVariables[baseVarId] = {
                name: nextName,
                type: basisType,
            };
            changed = true;
        }

        if (!isUi) {
            // Ensure parameters array matches schema (for additions/removals)
            if (nextParameters.length !== nextSchema.length + 1) {
                const rebuiltParams = [nextParameters[0]!];
                
                for (let i = 0; i < nextSchema.length; i++) {
                    const field = nextSchema[i]!;
                    const existingParam = node.parameters[i + 1];
                    if (existingParam) {
                        rebuiltParams.push(existingParam);
                    } else {
                        rebuiltParams.push(createParameterDefault(field.type));
                    }
                }
                nextParameters.splice(0, nextParameters.length, ...rebuiltParams);
                changed = true;
            }

            // Initialize with position if schema is empty
            if (nextSchema.length === 0 && !changed) {
                nextSchema.push({ id: randomUUID(), name: "position", type: "vector", isInput: true });
                changed = true;
            }
        } else {
            if (nextParameters.length !== 1) {
                nextParameters.splice(0, nextParameters.length, nextParameters[0]!);
                changed = true;
            }
            if (nextSchema.length > 0) {
                nextSchema.splice(0, nextSchema.length);
                changed = true;
            }
        }

        if (changed) {
            editor.updateNode(node.id, {
                parameters: nextParameters,
                variables: nextVariables,
                schema: nextSchema,
            });
        }
    }, [node.id, schema, node.parameters, node.variables, editor, isUi, basisType]);

    const addField = (name: string, type: string) => {
        if (schema.some(f => f.name === name)) return;
        const id = randomUUID();
        const next = [
            ...schema,
            { id, name, type: type as ParameterType, isInput: true } satisfies NonNullable<WorkflowNode["schema"]>[number],
        ];
        editor.updateNode(node.id, { schema: next });
    };

    const removeField = (id: string) => {
        const nextSchema = schema.filter((f) => f.id !== id);
        editor.updateNode(node.id, { 
            schema: nextSchema,
        });
    };

    const basisNodes = useMemo(() => {
        const nodes = Object.values(state.nodes);
        if (basisType === "ui") {
            return nodes.filter((n): n is WorkspaceNode<"ui"> => n.nodeType === "ui");
        }
        return nodes.filter((n): n is WorkspaceNode<"entity"> => n.nodeType === "entity");
    }, [state.nodes, basisType]);

    const currentBasisNode = useMemo(() => {
        return basisNodes.find(e => e.id === node.metadata);
    }, [basisNodes, node.metadata]);

    const availableParams = isUi ? [] : [
        { name: "width", type: "number" },
        { name: "height", type: "number" },
        { name: "friction", type: "number" },
        { name: "layer", type: "number" },
        { name: "color", type: "string" },
        { name: "health", type: "number" },
        { name: "team", type: "team" },
    ].filter(p => !schema.some(f => f.name === p.name));

    return (
        <div
            data-workflow-node-id={node.id}
            className="relative inline-flex no-pan"
            onClick={() => onNodeClick?.(node.id)}
            style={{ minWidth: 100 }}
            ref={containerRef}
            onPointerDown={headDragHandlers.onPointerDown}
        >
            {/* Expanded hover target */}
            <div
                className="absolute inset-y-0"
                style={{
                    left: hoverBox.left,
                    width: hoverBox.width || "100%",
                    pointerEvents: dndActive ? "auto" : "none",
                }}
                onDragEnter={handlers.onDragEnter}
                onDragOver={handlers.onDragOver}
                onDragLeave={handlers.onDragLeave}
                onDrop={handlers.onDrop}
            />
            {dropHint
                ? createPortal(
                    <div
                        className="pointer-events-none fixed h-1 rounded-sm bg-black dark:bg-white"
                        style={{
                            top: dropHint.line.top,
                            left: dropHint.line.left,
                            width: dropHint.line.width,
                            zIndex: 2147483647,
                        }}
                    />,
                    document.body
                )
                : null}

            <div className={`${nodeInfo.bgColor} border-2 border-black/20 inline-flex flex-col overflow-hidden rounded-lg text-white shadow-md`}>
                {/* Target: middle-left */}
                <Handle
                    type="target"
                    position={Position.Left}
                    id="body"
                    className="w-3 h-3 invisible transform -translate-y-1/2"
                    style={{ top: "50%" }}
                />

                {/* Main row */}
                <div className={`inline-flex min-w-[100px] items-center gap-2 ${nodeInfo.bgColor} min-h-18 px-4 py-2 font-semibold whitespace-nowrap`}>
                    <div className="flex font-mono items-center gap-4 tracking-wide text-xl">
                        <span>{isUi ? "Create UI element" : "Create entity"}</span>
                        
                        <Popover open={entityPopoverOpen} onOpenChange={setEntityPopoverOpen}>
                            <PopoverTrigger asChild>
                                <div className="inline-flex items-center gap-2 px-2 py-0.5 bg-white/10 hover:bg-white/20 rounded cursor-pointer transition-colors border border-white/10 text-lg">
                                    <span>{currentBasisNode?.node.name ?? "Select..."}</span>
                                    <ChevronDown size={14} />
                                </div>
                            </PopoverTrigger>
                            <PopoverContent className="p-0 w-48 dark:bg-m-black dark:text-m-white dark:border-m-white/20" align="start">
                                <Command className="dark:bg-m-black dark:text-m-white">
                                    <CommandList>
                                        <CommandEmpty>{isUi ? "No UI elements found." : "No entities found."}</CommandEmpty>
                                        <CommandGroup>
                                            {basisNodes.map(entity => (
                                                <CommandItem
                                                    key={entity.id}
                                                    onSelect={() => {
                                                        editor.updateNode(node.id, { metadata: entity.id });
                                                        setEntityPopoverOpen(false);
                                                    }}
                                                    className="dark:text-m-white"
                                                >
                                                    {entity.node.name}
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>

                        <ParameterComponent
                            value={node.parameters[0]!}
                            types={getParameterTypes(state, node, 0, workflowId)}
                            inUse={true}
                            ownerNodeId={workflowId}
                            hostWorkflowNodeId={node.id}
                            mustBeVariable={true}
                            isSpawnSlot={true}
                            parameterIndex={0}
                        />
                    </div>
                </div>

                {/* Indented schema rows */}
                    {!isUi && schema.map((field, i) => {
                    const paramIdx = i + 1;
                    const paramValue = node.parameters[paramIdx];
                    if (!paramValue) return null;

                    return (
                        <div
                            key={field.id}
                            className="inline-flex items-center px-4 py-2 border-t border-black/20 group"
                        >
                            <div className="flex font-mono items-center gap-3 tracking-wide text-xl pl-6 font-semibold">
                                <span>With</span>
                                <span className="text-white/60 capitalize">{field.name}</span>
                                <span>as</span>
                                <ParameterComponent
                                    value={paramValue}
                                    types={[field.type]}
                                    inUse={true}
                                    ownerNodeId={workflowId}
                                    hostWorkflowNodeId={node.id}
                                    isSpawnSlot={false}
                                    parameterIndex={paramIdx}
                                />
                                {field.name !== "position" && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            removeField(field.id);
                                        }}
                                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:text-rose-400"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}

                {/* Add button with dropdown */}
                {!isUi && (
                    <Popover open={paramPopoverOpen} onOpenChange={setParamPopoverOpen}>
                        <PopoverTrigger asChild>
                            <button className="w-full py-2 border-t border-black/20 flex justify-center items-center bg-white/5 hover:bg-white/15 transition-colors group">
                                <Plus size={24} className="text-white/50 group-hover:text-white transition-colors" />
                            </button>
                        </PopoverTrigger>
                        <PopoverContent className="p-0 w-48 dark:bg-m-black dark:text-m-white dark:border-m-white/20" align="center">
                            <Command className="dark:bg-m-black dark:text-m-white">
                                <CommandList>
                                    <CommandEmpty>No more parameters.</CommandEmpty>
                                    <CommandGroup heading="Add Parameter">
                                        {availableParams.map(p => (
                                            <CommandItem
                                                key={p.name}
                                                onSelect={() => {
                                                    addField(p.name, p.type);
                                                    setParamPopoverOpen(false);
                                                }}
                                                className="dark:text-m-white capitalize"
                                            >
                                                {p.name}
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                )}

                {/* Source: bottom-left */}
                <Handle
                    type="source"
                    position={Position.Bottom}
                    id="body"
                    className="w-3 h-3 invisible transform translate-x-1/2"
                    style={{ left: 20 }}
                />
            </div>
        </div>
    );
}

export default memo(CreateWorkflowNodeComponent);
