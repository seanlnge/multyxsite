"use client";

import { useCallback, useMemo, useState, type DragEvent } from 'react';
import type { EdgeProps } from '@xyflow/react';
import { BaseEdge, EdgeLabelRenderer } from '@xyflow/react';
import { Plus } from 'lucide-react';
import { useEditor } from '../../reducer/provider';
import type { WorkflowNodeType } from '../../reducer/types';
import { WORKFLOW_TEMPLATE_DRAG_TYPE } from '../../constants/dragTypes';

interface CustomEdgeData {
    sourceNodeId?: string;
    targetNodeId?: string;
}

export function CustomEdge({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourceHandleId,
    targetHandleId,
    style = {},
    data,
    markerEnd
}: EdgeProps) {
    const [hovered, setHovered] = useState(false);
    const { state, editor } = useEditor();
    
    // Orthogonal edge: down to child's center Y, then right into child's left side.
    const edgePath = useMemo(
        () => `M ${sourceX} ${sourceY} L ${sourceX} ${targetY} L ${targetX} ${targetY}`,
        [sourceX, sourceY, targetX, targetY]
    );
    
    const edgeData = data as CustomEdgeData;
    const { sourceNodeId, targetNodeId } = edgeData || {};
    
    void sourceHandleId;
    void targetHandleId;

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
                const payload = JSON.parse(raw) as { nodeType: WorkflowNodeType };
                if (!payload?.nodeType) return;

                editor.createWorkflowNode(
                    payload.nodeType,
                    sourceNodeId,
                    targetNodeId
                );
            } catch {
                // ignore malformed drops
            }
        },
        [editor, sourceNodeId, state.activeGroup, targetNodeId]
    );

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
        </>
    );
}
