"use client";

import { useCallback, useState } from 'react';
import { BaseEdge, EdgeProps, getBezierPath, EdgeLabelRenderer } from '@xyflow/react';
import { Plus } from 'lucide-react';

interface CustomEdgeData {
    openCreateMenu?: (x: number, y: number, sourceNodeId: string, targetNodeId?: string) => void;
    sourceNodeId?: string;
    targetNodeId?: string;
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
    
    const [edgePath, labelX, labelY] = getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
    });
    
    const edgeData = data as CustomEdgeData;
    const { openCreateMenu, sourceNodeId, targetNodeId } = edgeData || {};
    
    const handlePlusClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        if (openCreateMenu && sourceNodeId) {
            openCreateMenu(labelX, labelY, sourceNodeId, targetNodeId);
        }
    }, [openCreateMenu, sourceNodeId, targetNodeId, labelX, labelY]);
    
    return (
        <>
            <BaseEdge 
                id={id} 
                path={edgePath} 
                style={style}
                markerEnd={markerEnd as any}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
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
                >
                    {hovered && (
                        <button
                            onClick={handlePlusClick}
                            className="w-6 h-6 rounded-full bg-white dark:bg-gray-800 shadow-lg flex items-center justify-center cursor-pointer hover:scale-110 transition-transform border border-gray-200 dark:border-gray-600"
                            type="button"
                        >
                            <Plus className="w-4 h-4 text-gray-700 dark:text-gray-300" />
                        </button>
                    )}
                </div>
            </EdgeLabelRenderer>
        </>
    );
}
