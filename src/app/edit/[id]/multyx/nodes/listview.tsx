"use client";

import { EditorState, EditorStateDispatch } from "../editor";

export default function ListView({ editorState, editorStateDispatch }: { editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    return (
        <div>
            <div className="flex flex-col gap-2">
                { Object.values(editorState.nodes).map(node => (
                    <div key={node.node.nodeId} className="flex flex-row gap-2">
                        <div className="flex flex-col gap-2" onClick={() => editorStateDispatch({ action: "open", content: node.node.nodeId })}>
                            <h1>{node.node.nodeSettings.name}</h1>
                        </div>
                    </div>
                )) }
            </div>
        </div>
    );
}