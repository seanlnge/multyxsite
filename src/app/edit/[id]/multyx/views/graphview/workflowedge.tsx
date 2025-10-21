"use client";

import { memo, useState } from "react";
import { BaseEdge, EdgeProps, getBezierPath, EdgeLabelRenderer } from '@xyflow/react';
import { Plus } from "lucide-react";
import { Button } from "~/app/components/ui/button";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "~/app/components/ui/popover";

function WorkflowEdge({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style = {},
    markerEnd,
    data,
}: EdgeProps) {
    const [isHovered, setIsHovered] = useState(false);
    
    const [edgePath, labelX, labelY] = getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
    });

    return (
        <>
            <BaseEdge 
                path={edgePath} 
                markerEnd={markerEnd}
                style={{
                    ...style,
                    stroke: 'white',
                    strokeWidth: 2,
                }}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            />
            
            {/* Edge insertion button */}
            {isHovered && (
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
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    size="sm"
                                    className="h-6 w-6 p-0 bg-white/80 hover:bg-white text-gray-800 shadow-lg"
                                >
                                    <Plus className="w-3 h-3" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-48 p-2">
                                <div className="space-y-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="w-full justify-start text-xs"
                                        onClick={() => {
                                            // TODO: Open full node creation modal
                                            console.log('Create node between', data?.sourceNode?.nodeId, 'and', data?.targetNode?.nodeId);
                                        }}
                                    >
                                        Create Node
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="w-full justify-start text-xs"
                                        onClick={() => {
                                            // TODO: Create trigger inline
                                            console.log('Create trigger inline');
                                        }}
                                    >
                                        Trigger
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="w-full justify-start text-xs"
                                        onClick={() => {
                                            // TODO: Create call inline
                                            console.log('Create call inline');
                                        }}
                                    >
                                        Call
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="w-full justify-start text-xs"
                                        onClick={() => {
                                            // TODO: Create race inline
                                            console.log('Create race inline');
                                        }}
                                    >
                                        Race
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="w-full justify-start text-xs"
                                        onClick={() => {
                                            // TODO: Create switch inline
                                            console.log('Create switch inline');
                                        }}
                                    >
                                        Switch
                                    </Button>
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                </EdgeLabelRenderer>
            )}
        </>
    );
}

export default memo(WorkflowEdge);
