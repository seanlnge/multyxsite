"use client";

import { useState } from "react";
import { Button } from "~/app/components/ui/button";
import { Braces, Timer, GitBranch, SquareFunction, Monitor, Radio, Users } from "lucide-react";
import { MultyxTypeToColor } from "../utils";
import { useEditor } from "../reducer/provider";
import BasisActionMenu from "./basisactionmenu";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";

const BASIS_NODE_TYPES = [
    { type: "team", label: "Team", icon: Users },
    { type: "display", label: "Display", icon: Monitor },
    { type: "function", label: "Function", icon: SquareFunction },
    { type: "signal", label: "Signal", icon: Radio },
] as const;

const WORKFLOW_NODE_TYPES = [
    { type: "call", label: "Call", icon: SquareFunction },
    { type: "race", label: "Race", icon: Timer },
    { type: "switch", label: "Switch", icon: GitBranch },
    { type: "loop", label: "Loop", icon: Timer },
    { type: "if", label: "If", icon: GitBranch },
    { type: "director", label: "Director", icon: Monitor },
    { type: "random", label: "Random", icon: Timer },
    { type: "script", label: "Script", icon: Braces },
] as const;

export default function OrphanedNodeCreator() {
    const { state, editor } = useEditor();
    const [hoveredBasisType, setHoveredBasisType] = useState<string | null>(null);
    
    const handleWorkflowNodeClick = (nodeType: string) => {
        if (!state.activeWorkflow) return;
        editor.createWorkflowNode(nodeType as any, undefined, state.activeWorkflow, undefined);
    };
    
    return (
        <ScrollArea className="w-12 h-full">
            <div className="flex flex-col items-center gap-2 p-1">
                {/* Basis Node Templates */}
                <div className="space-y-2">
                    {BASIS_NODE_TYPES.map((basisNode) => {
                        const Icon = basisNode.icon;
                        const sysType = basisNode.type.charAt(0).toUpperCase() + basisNode.type.slice(1);
                        
                        return (
                            <div key={basisNode.type} className="relative">
                                <Button
                                    size="icon"
                                    className={`w-10 h-10 text-m-black dark:text-m-white flex flex-col justify-center items-center gap-0 rounded-sm relative border ${MultyxTypeToColor(sysType, ["bg", "border"])} hover:scale-105 transition-transform`}
                                    onMouseEnter={() => setHoveredBasisType(basisNode.type)}
                                    onMouseLeave={() => setHoveredBasisType(null)}
                                >
                                    <Icon className="w-5 h-5" />
                                </Button>
                                
                                {hoveredBasisType === basisNode.type && (
                                    <BasisActionMenu
                                        basisType={basisNode.type}
                                        onClose={() => setHoveredBasisType(null)}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
                
                {/* Separator */}
                <div className="border-t border-m-primary/50 my-2 w-full" />
                
                {/* Workflow Node Templates */}
                <div className="space-y-2">
                    {WORKFLOW_NODE_TYPES.map((workflowNode) => {
                        const Icon = workflowNode.icon;
                        
                        return (
                            <Button
                                key={workflowNode.type}
                                size="icon"
                                className="w-10 h-10 bg-slate-500/10 border-slate-500 text-slate-700 dark:text-slate-300 flex flex-col justify-center items-center gap-0 rounded-sm hover:bg-slate-500/20 transition-colors"
                                onClick={() => handleWorkflowNodeClick(workflowNode.type)}
                            >
                                <Icon className="w-5 h-5" />
                            </Button>
                        );
                    })}
                </div>
            </div>
            <ScrollBar orientation="vertical" className="w-1" />
        </ScrollArea>
    );
}