"use client";

import { EditorState } from "../editor";
import { EditorStateDispatch } from "../editor";
import FunctionSidebar from "./sidebar/function";
import TriggerSidebar from "./sidebar/trigger";
import InteractiveSidebar from "./sidebar/interactive";

// Sidebar component
export default function Sidebar({ editorState, editorStateDispatch }: { editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    if(!editorState.current) return null;
    if(editorState.current.nodeType == "function") return <FunctionSidebar editorState={editorState} editorStateDispatch={editorStateDispatch} />;
    if(editorState.current.nodeType == "interactive") return <InteractiveSidebar editorState={editorState} editorStateDispatch={editorStateDispatch} />;
    if(editorState.current.nodeType == "trigger") return <TriggerSidebar editorState={editorState} editorStateDispatch={editorStateDispatch} />;
}