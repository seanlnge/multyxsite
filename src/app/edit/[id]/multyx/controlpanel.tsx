import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "~/app/components/ui/tooltip";
import { Button } from "~/app/components/ui/button";
import { useEditor } from "./reducer/provider";
import { Plus } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";

export default function ControlPanel({ setIsCreateNodeDialogOpen }: { setIsCreateNodeDialogOpen: Dispatch<SetStateAction<boolean>> }) {
    return (<div className="mt-auto flex flex-col items-center gap-2 w-12 p-2 border-t border-m-primary/50">
        <TooltipProvider>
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
