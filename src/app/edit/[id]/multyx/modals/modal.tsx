import { WorkspaceNode } from "~/server/db/schema";
import FunctionModal from "./function";
import InteractiveModal from "./interactive";
import TriggerModal from "./trigger";
import type { EditorState, EditorStateAPI } from "../reducer/types";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";

export default function Modal({ node, state, editor }: { node: WorkspaceNode, state: EditorState, editor: EditorStateAPI }) {
    return (
        <ScrollArea dir="ltr" className="min-h-full">
            <div className="min-h-[calc(100vh-96px)] h-full w-96 max-w-96 border-l border-r border-m-black/15 bg-m-primary/10 dark:border-m-white/35">
                { node.nodeType == "function" && <FunctionModal node={node as WorkspaceNode<"function">} state={state} editor={editor} /> }
                { node.nodeType == "interactive" && <InteractiveModal node={node as WorkspaceNode<"interactive">} state={state} editor={editor} /> }
                { node.nodeType == "trigger" && <TriggerModal node={node as WorkspaceNode<"trigger">} state={state} editor={editor} /> }
            </div>
            <ScrollBar orientation="vertical" className="w-1" />
        </ScrollArea>
    );
}