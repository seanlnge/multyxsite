import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "~/app/components/ui/tooltip";
import { Button } from "~/app/components/ui/button";
import { useEditor } from "./reducer/provider";
import { useTester } from "./tester/provider";
import { Plus, FlaskConical, ImagePlay } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import { NODE_INFO } from "./nodes/nodeInfo";

export default function ControlPanel({ setIsCreateNodeDialogOpen }: { setIsCreateNodeDialogOpen: Dispatch<SetStateAction<boolean>> }) {
    const { state, editor } = useEditor();
    const tester = useTester();

    return (<div className="mt-auto flex flex-col items-center gap-2 w-12 p-2 border-t border-m-primary/50">
        <TooltipProvider>
            {state.tabs[state.activeTab]?.type === "display" && state.nodes[state.activeTab] && (() => {
                const displayNodeInfo = NODE_INFO.display;
                const DisplayIcon = displayNodeInfo?.icon;
                return (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30"
                                onClick={() => editor.openNode(state.nodes[state.activeTab]!.nodeId)}
                            >
                                {DisplayIcon && <DisplayIcon className="w-4 h-4" />}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                            <p className="font-semibold">{state.nodes[state.activeTab]!.nodeName}</p>
                            <p className="text-xs text-gray-400">{displayNodeInfo?.shortDescription || "display"}</p>
                        </TooltipContent>
                    </Tooltip>
                );
            })()}
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button 
                        id="client-view-button"
                        variant="ghost" 
                        size="icon" 
                        className={`text-m-black dark:text-m-white ${tester.clientDisplayOpen ? 'bg-blue-500/50 hover:bg-blue-500/60' : 'bg-blue-500/25 hover:bg-blue-500/40'}`}
                        onClick={() => {
                            tester.setClientDisplayOpen(!tester.clientDisplayOpen);
                        }}
                    >
                        <ImagePlay className="w-4 h-4" />
                    </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                    <p className="font-semibold">Client View</p>
                    <p className="text-xs text-gray-400">{tester.clientDisplayOpen ? "Hide client view" : "View and manage client iframes"}</p>
                </TooltipContent>
            </Tooltip>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button 
                        id="view-tester-button"
                        variant="ghost" 
                        size="icon" 
                        className={`text-m-black dark:text-m-white ${state.activeComponentId === "tester" ? 'bg-green-500/50 hover:bg-green-500/60' : 'bg-green-500/25 hover:bg-green-500/40'}`}
                        onClick={() => editor.openComponent("tester")}
                    >
                        <FlaskConical className="w-4 h-4" />
                    </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                    <p className="font-semibold">View Tester</p>
                    <p className="text-xs text-gray-400">{state.testerRunning ? "Test is running, click to view" : "Start testing your game"}</p>
                </TooltipContent>
            </Tooltip>
            <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30" onClick={() => {
                            setIsCreateNodeDialogOpen(true);
                        }}>
                            <Plus className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                        <p className="font-semibold">Add Node</p>
                        <p className="text-xs text-gray-400">Add a new node to the workspace</p>
                    </TooltipContent>
                </Tooltip>
        </TooltipProvider>
    </div>);
}