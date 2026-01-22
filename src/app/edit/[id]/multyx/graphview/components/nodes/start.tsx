"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Handle, Position } from "@xyflow/react";
import { ChevronDown } from "lucide-react";

import type { Parameter, ParameterType, WorkflowNode } from "@edit/reducer/types";
import { ParameterComponent } from "../parameters/parameter";
import { useEditor } from "@edit/reducer/provider";
import { WorkflowNodeInfo } from "@edit/utils";
import { useDragAndDrop, useHeadDrag } from "./draganddrop";
import { getParameterTypes, createParameterDefault } from '@edit/workflow/utils';
import { resolveExpressionType } from "../parameters/valuedrop";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from "~/app/components/ui/command";

interface WorkflowNodeData {
    groupId: string;
    workflowId: string;
    node: WorkflowNode;
    onNodeClick?: (nodeId: string) => void;
    parentId?: string | null;
}

function StartWorkflowNodeComponent({ data }: { data: WorkflowNodeData }) {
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
    const workflowHead = useMemo(() => {
        const head = state.nodes[workflowId];
        return head?.nodeType === "workflow" ? head : undefined;
    }, [state.nodes, workflowId]);

    const schema = useMemo(() => node.schema ?? [], [node.schema]);
    const [funcPopoverOpen, setFuncPopoverOpen] = useState(false);

    const functions = useMemo(() => {
        return Object.values(state.nodes).filter(
            n => n.nodeType === "workflow" && n.type === "describe"
        ) as WorkflowNode[];
    }, [state.nodes]);

    const currentFunction = useMemo(() => {
        return functions.find(f => f.id === node.metadata);
    }, [functions, node.metadata]);

    // Sync schema with the selected function's schema
    useEffect(() => {
        const isParameterCompatible = (param: Parameter, expected: ParameterType): boolean => {
            if (typeof expected === "string" && expected === "any") return true;
            const actual = resolveExpressionType(param, workflowHead, state);
            if (!actual) return false;
            if (typeof expected === "string") return actual === expected;
            if (typeof actual === "object" && actual?.nodeType === "list") {
                return expected.itemType === "any" || actual.itemType === expected.itemType;
            }
            return false;
        };

        let changed = false;
        const nextParameters = [...node.parameters];
        const nextVariables = { ...node.variables };

        // 0. Initialize/Sync the primary spawn variable (parameters[0])
        const firstParam = nextParameters[0];
        let baseVarId = firstParam?.nodeType === "variable" ? firstParam.variableId : null;
        if (!baseVarId) {
            baseVarId = "result";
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
                name: "result",
                type: "function",
            };
            changed = true;
        }

        if (!currentFunction) {
            if (changed) {
                editor.updateNode(node.id, {
                    parameters: nextParameters,
                    variables: nextVariables,
                });
            }
            return;
        }

        const targetSchema = (currentFunction.schema ?? []).filter(f => f.isInput);
        
        // Compare current schema with target schema
        const schemaChanged = JSON.stringify(schema.map(s => ({ name: s.name, type: s.type }))) !== 
                             JSON.stringify(targetSchema.map(s => ({ name: s.name, type: s.type })));

        const rebuiltParams = [nextParameters[0]!];
        let paramsChanged = false;
        const oldIndexById = new Map(schema.map((entry, index) => [entry.id, index]));
        for (const field of targetSchema) {
            const oldIndex = oldIndexById.get(field.id);
            const prevField = typeof oldIndex === "number" ? schema[oldIndex] : undefined;
            const existingParam =
                typeof oldIndex === "number"
                    ? node.parameters[oldIndex + 1]
                    : undefined;
            const fieldChanged =
                !prevField ||
                prevField.name !== field.name ||
                JSON.stringify(prevField.type) !== JSON.stringify(field.type);

            if (!fieldChanged && existingParam && isParameterCompatible(existingParam, field.type)) {
                rebuiltParams.push(existingParam);
            } else {
                rebuiltParams.push(createParameterDefault(field.type));
                paramsChanged = true;
            }
        }

        if (
            schemaChanged ||
            nextParameters.length !== targetSchema.length + 1 ||
            paramsChanged
        ) {
            nextParameters.splice(0, nextParameters.length, ...rebuiltParams);
            editor.updateNode(node.id, {
                schema: targetSchema,
                parameters: nextParameters,
                variables: nextVariables, // ensure result variable is kept
            });
            return;
        }

        if (changed) {
            editor.updateNode(node.id, {
                parameters: nextParameters,
                variables: nextVariables,
            });
        }
    }, [node.id, currentFunction, schema, node.parameters, node.variables, editor, state, workflowHead]);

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
                        <span>Start function</span>
                        
                        <Popover open={funcPopoverOpen} onOpenChange={setFuncPopoverOpen}>
                            <PopoverTrigger asChild>
                                <div className="inline-flex items-center gap-2 px-2 py-0.5 bg-white/10 hover:bg-white/20 rounded cursor-pointer transition-colors border border-white/10 text-lg">
                                    <span>
                                        {(() => {
                                            if (!currentFunction) return "Select...";
                                            const firstParam = currentFunction.parameters[0];
                                            const varId = firstParam?.nodeType === "variable" ? firstParam.variableId : null;
                                            return (varId ? currentFunction.variables[varId]?.name : null) ?? "anonymous";
                                        })()}
                                    </span>
                                    <ChevronDown size={14} />
                                </div>
                            </PopoverTrigger>
                            <PopoverContent className="p-0 w-48 dark:bg-m-black dark:text-m-white dark:border-m-white/20" align="start">
                                <Command className="dark:bg-m-black dark:text-m-white">
                                    <CommandList>
                                        <CommandEmpty>No functions found.</CommandEmpty>
                                        <CommandGroup>
                                            {functions.map(func => {
                                                const firstParam = func.parameters[0];
                                                const varId = firstParam?.nodeType === "variable" ? firstParam.variableId : null;
                                                const name = (varId ? func.variables[varId]?.name : null) ?? "anonymous";
                                                return (
                                                    <CommandItem
                                                        key={func.id}
                                                        onSelect={() => {
                                                            editor.updateNode(node.id, { metadata: func.id });
                                                            setFuncPopoverOpen(false);
                                                        }}
                                                        className="dark:text-m-white"
                                                    >
                                                        {name}
                                                    </CommandItem>
                                                );
                                            })}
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
                {schema.map((field, i) => {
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
                            </div>
                        </div>
                    );
                })}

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

export default memo(StartWorkflowNodeComponent);
