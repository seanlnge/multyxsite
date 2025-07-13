import { WorkspaceNode } from "~/server/db/schema";
import FunctionModal from "./function";
import InteractiveModal from "./interactive";
import TriggerModal from "./trigger";
import { EditorState } from "../editor";
import { EditorStateDispatch } from "../editor";

export default function Modal({ node, editorState, editorStateDispatch }: { node: WorkspaceNode, editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    return (
        <div className="h-full w-96 border-l border-r border-m-black/15 dark:border-m-white/35">
            { node.nodeType == "function" && <FunctionModal node={node as WorkspaceNode<"function">} editorState={editorState} editorStateDispatch={editorStateDispatch} /> }
            { node.nodeType == "interactive" && <InteractiveModal node={node as WorkspaceNode<"interactive">} editorState={editorState} editorStateDispatch={editorStateDispatch} /> }
            { node.nodeType == "trigger" && <TriggerModal node={node as WorkspaceNode<"trigger">} editorState={editorState} editorStateDispatch={editorStateDispatch} /> }
        </div>
    );
}