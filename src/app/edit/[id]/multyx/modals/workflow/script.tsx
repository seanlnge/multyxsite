"use client";

import CodeEditor from "../../code/code";
import type { WorkspaceNode } from "../../reducer/types";

export default function ScriptModal({ node }: { node: WorkspaceNode<"script"> }) {
    return (<CodeEditor selectedCodeUuid={node.node.code.uuid} />);
}