"use client";

import { Button } from "~/app/components/ui/button";
import { useEditor } from "../reducer/provider";
import BasisActionMenu from "./basisactionmenu";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { 
    NODE_INFO, 
    BASIS_NODE_TYPES_FOR_CREATE,
    WORKFLOW_NODE_TYPES_FOR_CREATE,
    getNodeInfo,
    getNodeBgColor,
    getNodeBorderColor
} from "../nodes/nodeInfo";
import type { WorkflowNodeType, WorkflowGroupTab } from "../reducer/types";

export default function OrphanedNodeCreator() {
    const { state, editor } = useEditor();
    
    const handleWorkflowNodeClick = (nodeType: WorkflowNodeType) => {
        if (!state.activeTab) return;
        const tab = state.tabs[state.activeTab] as WorkflowGroupTab | undefined;
        const headId = tab?.type === "workflowGroup" ? tab.headIds[0] : undefined;
        if (!headId) return;
        editor.createWorkflowNode(nodeType, undefined, headId, undefined);
    };
    
    return (
        <ScrollArea className="w-12 h-full">
            <div className="flex flex-col items-center gap-2 p-1">
                {/* Basis Node Templates */}
                <div className="space-y-2">
                    {BASIS_NODE_TYPES_FOR_CREATE.map((basisType) => {
                        const nodeInfo = getNodeInfo(basisType);
                        const Icon = nodeInfo.icon;
                        
                        return (
                            <BasisActionMenu key={basisType} basisType={basisType}>
                                <Button
                                    size="icon"
                                    className={`w-10 h-10 text-m-black dark:text-m-white flex flex-col justify-center items-center gap-0 rounded-sm relative border ${getNodeBgColor(basisType)} ${getNodeBorderColor(basisType)} hover:scale-105 transition-transform`}
                                >
                                    <Icon className="w-5 h-5" />
                                </Button>
                            </BasisActionMenu>
                        );
                    })}
                </div>
                
                {/* Separator */}
                <div className="border-t border-m-primary/50 my-2 w-full" />
                
                {/* Workflow Node Templates */}
                <div className="space-y-2">
                    {WORKFLOW_NODE_TYPES_FOR_CREATE.map((workflowType) => {
                        const nodeInfo = NODE_INFO[workflowType];
                        const Icon = nodeInfo.icon;
                        
                        return (
                            <Button
                                key={workflowType}
                                size="icon"
                                className={`w-10 h-10 ${getNodeBgColor(workflowType)} ${getNodeBorderColor(workflowType)} text-slate-700 dark:text-slate-300 flex flex-col justify-center items-center gap-0 rounded-sm hover:opacity-80 transition-opacity`}
                                onClick={() => handleWorkflowNodeClick(workflowType)}
                            >
                                <Icon className="w-5 h-5" />
                            </Button>
                        );
                    })}
                </div>
            </div>
            <ScrollBar orientation="vertical" width="w-1" />
        </ScrollArea>
    );
}