import type { WorkspaceNode } from "../reducer/types";
import FunctionModal from "./function";
import InteractiveModal from "./interactive";
import TriggerModal from "./trigger";
import SpaceModal from "./space";
import SignalModal from "./signal";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import ClientModal from "./client";
import MultyxModal from "./multyx";

export default function Modal({ node, multyx }: { node?: WorkspaceNode, multyx?: boolean }) {
    return (
        <ScrollArea dir="ltr" className="min-h-full">
            <div className="min-h-[calc(100vh-96px)] h-full w-96 max-w-96 dark:bg-m-primary-ultradark/70 bg-m-primary-ultralight/70">
                { multyx && <MultyxModal /> }
                { node?.nodeType == "client" && <ClientModal node={node as WorkspaceNode<"client">} /> }
                { node?.nodeType == "function" && <FunctionModal node={node as WorkspaceNode<"function">} /> }
                { node?.nodeType == "interactive" && <InteractiveModal node={node as WorkspaceNode<"interactive">} /> }
                { node?.nodeType == "trigger" && <TriggerModal node={node as WorkspaceNode<"trigger">} /> }
                { node?.nodeType == "space" && <SpaceModal node={node as WorkspaceNode<"space">} /> }
                { node?.nodeType == "signal" && <SignalModal node={node as WorkspaceNode<"signal">} /> }
            </div>
            <ScrollBar orientation="vertical" className="w-1" />
        </ScrollArea>
    );
}