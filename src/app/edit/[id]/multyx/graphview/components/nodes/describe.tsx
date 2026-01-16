"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Handle, Position } from "@xyflow/react";
import { Plus, Trash2 } from "lucide-react";

import type { WorkflowNode, Variable } from "@edit/reducer/types";
import { ParameterComponent } from "../parameters/parameter";
import { useEditor } from "@edit/reducer/provider";
import { WorkflowNodeInfo, randomUUID } from "@edit/utils";
import { useDragAndDrop, useHeadDrag } from "./draganddrop";
import { getParameterTypes } from '@edit/workflow/utils';

interface WorkflowNodeData {
    groupId: string;
    workflowId: string;
    node: WorkflowNode;
    onNodeClick?: (nodeId: string) => void;
    parentId?: string | null;
}

function DescribeWorkflowNodeComponent({ data }: { data: WorkflowNodeData }) {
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

    const schema = node.schema ?? [];

    const funcVar = node.parameters[0] as Variable | undefined;
    const funcName = useMemo(() => {
        if (!funcVar) return "";
        return node.variables[funcVar.variableId]?.name ?? "";
    }, [funcVar, node.variables]);

    const [draftName, setDraftName] = useState(funcName);
    useEffect(() => {
        setDraftName(funcName);
    }, [funcName]);

    const onNameBlur = () => {
        if (!funcVar || !draftName.trim()) {
            setDraftName(funcName);
            return;
        }
        editor.updateVariable(node.id, node.id, funcVar.variableId, { name: draftName.trim() });
    };

    // Sync schema with parameters and variables
    useEffect(() => {
        let changed = false;
        const nextParameters = [...node.parameters];
        const nextVariables = { ...node.variables };
        const nextSchema = [...schema];

        // 0. Initialize/Sync the function variable (parameters[0])
        let funcVarId = nextParameters[0]?.nodeType === "variable" ? (nextParameters[0] as Variable).variableId : null;
        if (!funcVarId) {
            funcVarId = randomUUID();
            nextParameters[0] = {
                nodeType: "variable",
                ownerNodeId: node.id,
                variableId: funcVarId,
                isSpawn: true,
                isLiteral: false,
            };
            changed = true;
        }
        if (!nextVariables[funcVarId]) {
            nextVariables[funcVarId] = {
                name: "myFunction",
                type: "function",
            };
            changed = true;
        }

        // 1. Identify renames from the variables record (updated by VariableComponent)
        const renames = new Map<string, string>(); // oldVarId -> newName
        for (const [varId, varInfo] of Object.entries(nextVariables)) {
            // Check for renames in schema fields
            if (varId !== varInfo.name && schema.some(f => f.name === varId)) {
                renames.set(varId, varInfo.name);
            }
            // Check for rename of the main function variable
            if (varId === funcVarId && varId !== varInfo.name) {
                // Actually for the main function variable, we want the key to stay stable (UUID)
                // but we update the display name. This is already handled by VariableComponent if used,
                // but since we use a custom input box, we handle it in onNameBlur.
            }
        }

        if (renames.size > 0) {
            for (const [oldName, newName] of renames.entries()) {
                const sIdx = nextSchema.findIndex(f => f.name === oldName);
                if (sIdx !== -1) {
                    const field = nextSchema[sIdx]!;
                    nextSchema[sIdx] = { ...field, name: newName };
                    
                    // Move metadata to new key
                    const meta = nextVariables[oldName]!;
                    nextVariables[newName] = { ...meta, name: newName };
                    delete nextVariables[oldName];
                    
                    // Update parameter variableId at index sIdx + 1
                    const pIdx = sIdx + 1;
                    if (nextParameters[pIdx]?.nodeType === "variable") {
                        nextParameters[pIdx] = { ...(nextParameters[pIdx] as Variable), variableId: newName };
                    }
                    changed = true;
                }
            }
        }

        // 2. Sync schema BACK from variables metadata (for type changes)
        for (let i = 0; i < nextSchema.length; i++) {
            const field = nextSchema[i]!;
            const meta = nextVariables[field.name];
            if (meta && JSON.stringify(field.type) !== JSON.stringify(meta.type)) {
                nextSchema[i] = { ...field, type: meta.type };
                changed = true;
            }
        }

        // 3. Ensure parameters array and variables record match schema (for additions/removals)
        if (nextParameters.length !== nextSchema.length + 1) {
            // Rebuild parameters from index 1 onwards
            const baseParam = nextParameters[0];
            const rebuiltParams = [baseParam!];
            
            for (const field of nextSchema) {
                rebuiltParams.push({
                    nodeType: "variable",
                    ownerNodeId: node.id,
                    variableId: field.name,
                    isSpawn: true,
                    isLiteral: false,
                });
                
                // Ensure variables metadata exists
                if (!nextVariables[field.name]) {
                    nextVariables[field.name] = {
                        name: field.name,
                        type: field.type,
                    };
                }
            }
            nextParameters.splice(0, nextParameters.length, ...rebuiltParams);
            changed = true;
        }

        if (changed) {
            editor.updateNode(node.id, {
                parameters: nextParameters,
                variables: nextVariables,
                schema: nextSchema,
            });
        }
    }, [node.id, schema, node.parameters, node.variables, editor]);

    const addField = (e: React.MouseEvent) => {
        e.stopPropagation();
        const id = randomUUID();
        // Ensure name is unique
        let name = `arg${schema.length + 1}`;
        let i = 1;
        while (schema.some(f => f.name === name)) {
            name = `arg${schema.length + 1}_${i++}`;
        }

        const next = [
            ...schema,
            { id, name, type: "number", isInput: true } satisfies NonNullable<WorkflowNode["schema"]>[number],
        ];
        editor.updateNode(node.id, { schema: next });
    };

    const removeField = (id: string) => {
        const field = schema.find(f => f.id === id);
        const nextSchema = schema.filter((f) => f.id !== id);
        
        // Also remove from variables record immediately to avoid stale sync
        const nextVariables = { ...node.variables };
        if (field) delete nextVariables[field.name];

        editor.updateNode(node.id, { 
            schema: nextSchema,
            variables: nextVariables
        });
    };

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
                        <span>Describe function</span>
                        <div className="relative inline-flex items-center min-w-20">
                            <input
                                className="bg-white/10 hover:bg-white/20 focus:bg-white/20 outline-hidden px-3 py-1 rounded transition-colors border border-white/10 text-lg text-white placeholder:text-white/30"
                                style={{ width: `${Math.max(draftName.length, 10) + 2}ch` }}
                                value={draftName}
                                onChange={(e) => setDraftName(e.target.value)}
                                onBlur={onNameBlur}
                                placeholder="function name..."
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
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
                                <ParameterComponent
                                    value={paramValue}
                                    types={["any"]}
                                    inUse={true}
                                    ownerNodeId={workflowId}
                                    hostWorkflowNodeId={node.id}
                                    isSpawnSlot={true}
                                    parameterIndex={paramIdx}
                                />
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        removeField(field.id);
                                    }}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:text-rose-400"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    );
                })}

                {/* Add button */}
                <button
                    onClick={addField}
                    className="w-full py-2 border-t border-black/20 flex justify-center items-center bg-white/5 hover:bg-white/15 transition-colors group"
                >
                    <Plus size={24} className="text-white/50 group-hover:text-white transition-colors" />
                </button>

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

export default memo(DescribeWorkflowNodeComponent);
