"use client";

import type { EditorState, EditorStateAPI } from "../reducer/types";
import { useEditor } from "../reducer/provider";

export default function TableView() {
    const { state, editor } = useEditor();
    
    return (
        <div>
            <h1>Table View</h1>
        </div>
    );
}