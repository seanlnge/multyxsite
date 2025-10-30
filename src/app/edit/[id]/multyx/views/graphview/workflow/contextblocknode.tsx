"use client";

import { memo } from "react";
import { Handle, Position } from '@xyflow/react';

interface ContextBlockNodeData {
    name: string;
    type: string;
    ownerNodeId: string; // The workflow node this context block belongs to
}

function ContextBlockNode({ data }: { data: ContextBlockNodeData }) {
    const { name, type } = data;
    
    return (
        <div className="w-[50px] h-[40px] relative">
            {/* Context block styling */}
            <div className="w-full h-full bg-slate-500/50 rounded-lg border-2 border-slate-500 flex items-center justify-center">
                <div className="text-[9px] leading-tight text-white text-center px-1 truncate">
                    <div className="truncate" title={name}>{name}</div>
                    <div className="opacity-80 truncate" title={type}>{type}</div>
                </div>
            </div>
            
            {/* No interactive handles: context blocks are visual-only and connect implicitly to owner */}
            
            {/* Node is not draggable - we control its position */}
        </div>
    );
}

export default memo(ContextBlockNode);

