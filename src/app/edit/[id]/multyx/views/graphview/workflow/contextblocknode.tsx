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
        <div className="w-14 h-10 relative">
            {/* Context block styling */}
            <div className="w-full h-full bg-slate-700/70 rounded-lg border-2 border-slate-800 dark:border-slate-300 flex items-center justify-center">
                <div className="text-[9px] leading-tight text-white text-center px-1 truncate">
                    <div className="truncate" title={name}>{name}</div>
                    <div className="opacity-80 truncate" title={type}>{type}</div>
                </div>
            </div>
        </div>
    );
}

export default memo(ContextBlockNode);

