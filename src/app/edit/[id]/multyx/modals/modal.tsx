import { WorkspaceNode } from "~/server/db/schema";
import FunctionModal from "./function";
import InteractiveModal from "./interactive";
import TriggerModal from "./trigger";
import { EditorState, EditorStateAPI } from "../editor";

export default function Modal({ node, state, editor }: { node: WorkspaceNode, state: EditorState, editor: EditorStateAPI }) {
    return (
        <div className="h-full w-96 max-w-96 border-l border-r border-m-black/15 dark:border-m-white/35">
            { node.nodeType == "function" && <FunctionModal node={node as WorkspaceNode<"function">} state={state} editor={editor} /> }
            { node.nodeType == "interactive" && <InteractiveModal node={node as WorkspaceNode<"interactive">} state={state} editor={editor} /> }
            { node.nodeType == "trigger" && <TriggerModal node={node as WorkspaceNode<"trigger">} state={state} editor={editor} /> }
        </div>
    );
}