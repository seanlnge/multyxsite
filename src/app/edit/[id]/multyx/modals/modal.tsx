import { WorkspaceNode } from "~/server/db/schema";
import FunctionModal from "./function";
import InteractiveModal from "./interactive";
import TriggerModal from "./trigger";
import SpaceModal from "./space";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";

export default function Modal({ node }: { node: WorkspaceNode }) {
    return (
        <ScrollArea dir="ltr" className="min-h-full">
            <div className="min-h-[calc(100vh-96px)] h-full w-96 max-w-96 dark:bg-m-primary-ultradark/70 bg-m-primary-ultralight/70">
                { node.nodeType == "function" && <FunctionModal node={node as WorkspaceNode<"function">} /> }
                { node.nodeType == "interactive" && <InteractiveModal node={node as WorkspaceNode<"interactive">} /> }
                { node.nodeType == "trigger" && <TriggerModal node={node as WorkspaceNode<"trigger">} /> }
                { node.nodeType == "space" && <SpaceModal node={node as WorkspaceNode<"space">} /> }
            </div>
            <ScrollBar orientation="vertical" className="w-1" />
        </ScrollArea>
    );
}