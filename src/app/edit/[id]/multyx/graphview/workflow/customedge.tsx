"use client";

import { useCallback, useMemo, useState, type DragEvent } from 'react';
import type { EdgeProps } from '@xyflow/react';
import { BaseEdge, getStraightPath, EdgeLabelRenderer } from '@xyflow/react';
import { Plus } from 'lucide-react';
import { useEditor } from '../../reducer/provider';
import type { WorkflowNodeConfig, WorkflowNodeType } from '../../reducer/types';
import { WORKFLOW_TEMPLATE_DRAG_TYPE } from '../../constants/dragTypes';

interface CustomEdgeData {
    openCreateMenu?: (sourceNodeId: string, targetNodeId?: string) => void;
    sourceNodeId?: string;
    targetNodeId?: string;
    order?: number;
}

export function CustomEdge({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    sourceHandleId,
    targetHandleId,
    style = {},
    data,
    markerEnd
}: EdgeProps) {
    const [hovered, setHovered] = useState(false);
    const { state, editor } = useEditor();
    
    const [edgePath, labelX, labelY] = getStraightPath({
        sourceX,
        sourceY,
        targetX,
        targetY,
    });
    
    const edgeData = data as CustomEdgeData;
    const { openCreateMenu, sourceNodeId, targetNodeId, order } = edgeData || {};
    
    const isBodyEdge = sourceHandleId === "body" || targetHandleId === "body";

    const handlePlusClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        if (openCreateMenu && sourceNodeId) {
            openCreateMenu(sourceNodeId, targetNodeId);
        }
    }, [openCreateMenu, sourceNodeId, targetNodeId]);

    const allowDrop = useCallback((event: DragEvent) => {
        if (event.dataTransfer.types?.includes(WORKFLOW_TEMPLATE_DRAG_TYPE)) {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
        }
    }, []);

    const handleDrop = useCallback(
        (event: DragEvent) => {
            if (!sourceNodeId || !targetNodeId) return;
            const raw = event.dataTransfer.getData(WORKFLOW_TEMPLATE_DRAG_TYPE);
            if (!raw) return;
            event.preventDefault();

            try {
                const payload = JSON.parse(raw) as { nodeType: WorkflowNodeType; config?: WorkflowNodeConfig; nodeName?: string };
                if (!payload?.nodeType) return;

                editor.createWorkflowNode(
                    payload.nodeType,
                    undefined,
                    state.activeTab,
                    sourceNodeId,
                    { sourceId: sourceNodeId, targetId: targetNodeId },
                    payload.config,
                    payload.nodeName
                );
            } catch {
                // ignore malformed drops
            }
        },
        [editor, sourceNodeId, state.activeTab, targetNodeId]
    );

    // Don't put plus button on node -> nodecase edges (race/switch nodes)
    const isTargetCase = useMemo(() =>
        targetNodeId && (state.nodes[targetNodeId]?.nodeType === 'raceCase' || state.nodes[targetNodeId]?.nodeType === 'switchCase')
    , [targetNodeId, state.nodes]);

    return (
        <>
            {/* Visible edge */}
            <BaseEdge 
                id={id} 
                path={edgePath} 
                style={style}
                markerEnd={markerEnd}
            />
            {/* Invisible wider path for better hover detection */}
            <path
                d={edgePath}
                fill="none"
                stroke="transparent"
                strokeWidth={20}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                style={{ cursor: 'pointer' }}
                onDragOver={allowDrop}
                onDrop={handleDrop}
            />
            <EdgeLabelRenderer>
                <div
                    style={{
                        position: 'absolute',
                        transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
                        fontSize: 12,
                        pointerEvents: 'all',
                    }}
                    className="nodrag nopan"
                    onMouseEnter={() => setHovered(true)}
                    onMouseLeave={() => setHovered(false)}
                    onDragOver={allowDrop}
                    onDrop={handleDrop}
                >
                    {order !== undefined && (
                        <div className="bg-purple-500 text-white px-2 py-1 rounded-full text-xs font-semibold shadow-lg flex items-center justify-center">
                            {order}
                        </div>
                    )}
                    {hovered && !isTargetCase && (
                        <button
                            onClick={handlePlusClick}
                            className="w-6 h-6 rounded-full bg-slate-300 border border-slate-200 shadow-lg flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
                            type="button"
                        >
                            <Plus className="w-4 h-4 text-gray-700" />
                        </button>
                    )}
                </div>
            </EdgeLabelRenderer>
        </>
    );
}
