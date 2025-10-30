import { Handle, Position } from "@xyflow/react";
import { WorkspaceNode } from "../../../reducer/types";
import { Dice5 } from "lucide-react";
import { TypeToBgColor, TypeToBorderColor } from "../../../utils";

interface RandomNodeData {
    node: WorkspaceNode<"random">;
    onNodeClick?: (nodeId: string) => void;
    openCreateMenu?: (x: number, y: number, sourceNodeId: string) => void;
}

export default function RandomNode({ data }: { data: RandomNodeData }) {
    const { node, onNodeClick, openCreateMenu } = data;
    const randomNode = node.node;

    return (
        <div className="relative">
            {/* Main Race Node */}
            <div
                className={`w-[120px] h-[40px]`}
                onClick={() => onNodeClick?.(node.nodeId)}
            >
                <Handle type="target" position={Position.Top} id="then" className="w-3 h-3 bg-white" />
                
                <div className={`flex flex-row h-full bg-slate-500/10 rounded-lg border-2 ${TypeToBorderColor("Random")}`}>
                    {/* Part 1: Node name (left, colored) */}
                    <div className={`w-14 flex items-center justify-center cursor-pointer transition-all hover:shadow-xl ${TypeToBgColor("Random")} ${TypeToBorderColor("Random")}`}>
                        <Dice5 className="w-5 h-5 text-teal-200" />
                    </div>
                    
                    {/* Part 3: Context block (milliseconds) */}
                    <div className="flex items-center px-2 bg-teal-500/10 rounded-r-lg flex-1">
                        <div className="text-xs text-slate-400 font-medium truncate">Randomizer</div>
                    </div>
                </div>
                
                {/* Single source handle for case connections */}
                <Handle
                    type="source"
                    position={Position.Bottom}
                    id="case"
                    className="w-3 h-3 bg-teal-500"
                />

                {/* Plus button if no cases */}
                {(!randomNode.cases || randomNode.cases.length === 0) && (
                    <div 
                        className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2"
                        onClick={(e) => {
                            e.stopPropagation();
                            const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
                            openCreateMenu?.(rect.left + rect.width / 2, rect.bottom, node.nodeId);
                        }}
                    >
                        <div className="w-6 h-6 rounded-full bg-m-white/50 flex items-center justify-center cursor-pointer opacity-0 hover:opacity-100 transition-opacity">
                            +
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}