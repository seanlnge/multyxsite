import { useState } from "react";
import { getBezierPath, useInternalNode, type MarkerType, EdgeLabelRenderer } from '@xyflow/react';
import { getEdgeParams } from './floatingedge';
import type { WorkspaceNode } from "../../reducer/types";
import { ChevronRight } from "lucide-react";

interface HoverableEdgeProps {
  id: string;
  source: string;
  target: string;
  markerEnd: MarkerType;
  style: React.CSSProperties;
  data?: {
    sourceNode: WorkspaceNode;
    targetNode: WorkspaceNode;
    edgeType: "trigger" | "reference" | "state";
  };
}

function HoverableEdge({ 
    id, 
    source, 
    target, 
    markerEnd, 
    style, 
    data 
}: HoverableEdgeProps) {
    const [isHovered, setIsHovered] = useState(false);
    const internalSourceNode = useInternalNode(source);
    const internalTargetNode = useInternalNode(target);

    if (!internalSourceNode || !internalTargetNode || !data) {
        return null;
    }

    const { sourceNode, targetNode, edgeType } = data;

    const { sx, sy, tx, ty, sourcePos, targetPos } = getEdgeParams(
        internalSourceNode,
        internalTargetNode,
    );

    const [edgePath] = getBezierPath({
        sourceX: sx,
        sourceY: sy,
        sourcePosition: sourcePos,
        targetPosition: targetPos,
        targetX: tx,
        targetY: ty,
    });

    // Calculate center point of the edge for positioning the hover content
    const centerX = (sx + tx) / 2;
    const centerY = (sy + ty) / 2;

    // Get node colors for the dialog
    const getNodeColor = (nodeType: string) => {
        const capitalizedType = nodeType.charAt(0).toUpperCase() + nodeType.slice(1);
        // Map node types to their border colors for the dialog squares
        const colorMap: Record<string, string> = {
            "Client": "border-cyan-500 bg-cyan-500/20",
            "Team": "border-emerald-500 bg-emerald-500/20", 
            "State": "border-rose-500 bg-rose-500/20",
            "Function": "border-stone-500 bg-stone-500/20",
            "Trigger": "border-fuchsia-500 bg-fuchsia-500/20",
            "Display": "border-amber-500 bg-amber-500/20",
            "Signal": "border-slate-400 bg-slate-400/20",
            "Multyx": "border-purple-500 bg-purple-500/20",
        };
        return colorMap[capitalizedType] ?? "border-gray-500 bg-gray-500/20";
    };

    const sourceColor = getNodeColor(sourceNode.nodeType);
    const targetColor = getNodeColor(targetNode.nodeType);

    // Get relationship description
    const getRelationshipDescription = () => {
        const sourceName = sourceNode.nodeName;
        const targetName = targetNode.nodeName;

        const targetJSX = <span className="font-semibold text-m-black dark:text-m-white">{targetName}</span>;
        const sourceJSX = <span className="font-semibold text-m-black dark:text-m-white">{sourceName}</span>;
        
        switch (edgeType) {
            case "trigger":
                return <span className="font-light font-header text-m-black/80 dark:text-m-white/80">{sourceJSX} triggers {targetJSX}</span>;
            case "reference":
                return <span className="font-light font-header text-m-black/80 dark:text-m-white/80">{sourceJSX} is used by {targetJSX}</span>;
            case "state":
                return <span className="font-light font-header text-m-black/80 dark:text-m-white/80">{sourceJSX} controls state of {targetJSX}</span>;
            default:
                return <span className="font-light font-header text-m-black/80 dark:text-m-white/80">{sourceJSX} is connected to {targetJSX}</span>;
        }
    };

    return (
        <>
        <g>
            <path
            id={id}
            className="react-flow__edge-interaction cursor-pointer"
            d={edgePath}
            strokeWidth={10} // Make hoverable area larger
            fill="none"
            stroke="transparent"
            pointerEvents="stroke"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            />
            <path
            className="react-flow__edge-path"
            d={edgePath}
            markerEnd={markerEnd}
            style={style}
            strokeWidth={2} // Visual stroke
            fill="none"
            pointerEvents="none"
            />
        </g>

        {/* Custom hover content positioned above the center of the edge */}
        {isHovered && (<EdgeLabelRenderer
        >

            <div 
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)} style={{
                    position: 'absolute',
                    transform: `translate(-50%, -50%) translate(${centerX}px, ${centerY}px)`,
                    pointerEvents: 'auto',   // enable hover/click
                }}
                className="w-min bg-gray-100 z-[999] dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg shadow-lg p-2"
            >
                <div className="space-y-1">
                    {/* Node color indicators */}
                    <div className="flex items-center justify-center gap-0">
                        <div className={`w-fit h-6 px-1 rounded border-2 ${sourceColor} flex items-center justify-center`}>
                            <span className="text-xs font-medium text-white">
                                {sourceNode.nodeType.charAt(0).toUpperCase() + sourceNode.nodeType.slice(1)}
                            </span>
                        </div>
                        
                        <div className="flex-1 relative flex items-center justify-between">
                            <div className="absolute left-0 right-0 h-0.5 bg-white dark:bg-gray-200" />
                            <div></div>
                            <ChevronRight className="w-4 h-4 translate-x-1 text-white dark:text-gray-200" />
                            <ChevronRight className="w-4 h-4 translate-x-1 text-white dark:text-gray-200" />
                        </div>
                        
                        <div className={`w-fit h-6 px-1 rounded border-2 ${targetColor} flex items-center justify-center`}>
                            <span className="text-xs font-medium text-white">
                                {targetNode.nodeType.charAt(0).toUpperCase() + targetNode.nodeType.slice(1)}
                            </span>
                        </div>
                    </div>

                    {/* Relationship description */}
                    <div className="text-center text-nowrap">
                        {getRelationshipDescription()}
                    </div>
                </div>
            </div>
            </EdgeLabelRenderer>
        )}
    </>);
}

export default HoverableEdge;