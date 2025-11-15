"use client";

import { useCallback, useMemo, useState } from 'react';
import type { EdgeProps } from '@xyflow/react';
import { BaseEdge, getBezierPath, EdgeLabelRenderer } from '@xyflow/react';
import { Plus } from 'lucide-react';
import { useEditor } from '../../reducer/provider';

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
    style = {},
    data,
    markerEnd
}: EdgeProps) {
    const [hovered, setHovered] = useState(false);
    const { state } = useEditor();
    
    const [edgePath, labelX, labelY] = getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
    });
    
    const edgeData = data as CustomEdgeData;
    const { openCreateMenu, sourceNodeId, targetNodeId, order } = edgeData || {};
    
    const handlePlusClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        if (openCreateMenu && sourceNodeId) {
            openCreateMenu(sourceNodeId, targetNodeId);
        }
    }, [openCreateMenu, sourceNodeId, targetNodeId]);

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
