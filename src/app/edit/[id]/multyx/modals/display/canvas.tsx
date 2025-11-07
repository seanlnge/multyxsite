"use client";

import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import BaseDisplayModal from "./base";

export default function CanvasModal({ node }: { node: WorkspaceNode<"canvas"> }) {
    return <BaseDisplayModal node={node} />;
}