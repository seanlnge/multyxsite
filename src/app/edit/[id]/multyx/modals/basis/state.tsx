"use client";

import CodeEditor from "~/app/edit/[id]/multyx/code/code";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";

export default function StateModal({ node }: { node: WorkspaceNode<"state"> }) {
    return <CodeEditor selectedCodeUuid={node.node.code.uuid} />;
}
