"use client";

import { memo, useState } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { WorkspaceNode, Value } from "@edit/reducer/types";
import { NODE_INFO } from "@edit/nodes/nodeInfo";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { hasIncomingConnection } from "../../utils";
import { ValueComponent } from '../parameters/values';

interface TriggerNodeData {
    node: WorkspaceNode<"trigger">;
    onNodeClick?: (nodeId: string) => void;
    onHoverCondition?: (nodeId: string | null) => void;
    allNodes?: Record<string, WorkspaceNode>;
    openCreateMenu?: (sourceNodeId: string) => void;
}

// Helper to format ParameterValue as a display string
function formatParameterValue(value: Value | undefined): string {
    if (!value || value.isLiteral !== true) return "(condition)";
    switch (value.type) {
        case "number":
        case "string":
        case "boolean":
            return String(value.value);
        default:
            return "(condition)";
    }
}

function TriggerNode({ data }: { data: TriggerNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const triggerNode = node.node;
    const [isNodeHovered, setIsNodeHovered] = useState(false);
    const [isPlusButtonHovered, setIsPlusButtonHovered] = useState(false);
    const allNodes = (data as unknown as Record<string, unknown>).allNodes ?? {};
    const incoming = hasIncomingConnection(node.nodeId, allNodes as Record<string, WorkspaceNode>);
    
    const isOrphaned = !triggerNode.then;
    const conditionLabel = formatParameterValue(triggerNode.condition);

    return (
        <div
            id="trigger-node-block"
            className="relative inline-flex"
            onClick={() => onNodeClick?.(node.nodeId)}
            onMouseEnter={() => setIsNodeHovered(true)}
            onMouseLeave={() => setIsPlusButtonHovered(false)}
        >
            <div className={`inline-flex items-center gap-2 rounded-t-lg ${NODE_INFO.trigger.bgColor} text-white shadow-md min-h-22 px-4 py-2 font-semibold whitespace-nowrap`}>
                <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white border border-white/60 invisible" style={{ left: 20 }} />

                <div className="flex font-mono items-center gap-4 tracking-wide text-xl">
                    <span>When</span>
                    <ValueComponent value={triggerNode.condition} inUse={true} ownerNodeId={node.nodeId} />
                    <span>is true</span>
                </div>

                <Handle type="source" position={Position.Right} id="context" className="invisible pointer-events-none" />
                <Handle type="source" position={Position.Bottom} id="then" className="w-3 h-3 bg-white border border-fuchsia-200 invisible" style={{ left: 20 }} />
            </div>
            
            {isOrphaned && (
                <div 
                    id="trigger-then-plus-button"
                    className={`absolute bottom-0 transition-opacity ${isNodeHovered || isPlusButtonHovered ? 'opacity-100' : 'opacity-0'}`}
                    style={{ left: 20, transform: 'translate(-50%, 50%)' }}
                    title="Add a node after this one completes"
                    onClick={(e) => {
                        e.stopPropagation();
                        openCreateMenu?.(node.nodeId);
                    }}
                    onMouseEnter={() => setIsPlusButtonHovered(true)}
                    onMouseLeave={() => setIsPlusButtonHovered(false)}
                >
                    <div className="w-6 h-6 rounded-full bg-white text-fuchsia-700 border border-fuchsia-200 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                        +
                    </div>
                </div>
            )}
        </div>
    );
}

export default memo(TriggerNode);
