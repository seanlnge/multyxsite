"use client";

import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import CodeEditor from "~/app/edit/[id]/multyx/code/code";

export default function FunctionModal({ node }: { node: WorkspaceNode<"function"> }) {
    return (<CodeEditor selectedCodeUuid={node.node.code.uuid} />);
}