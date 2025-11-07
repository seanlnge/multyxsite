"use client";

import type { WorkspaceNode } from "../../reducer/types";
import BaseDisplayModal from "./base";

export default function BoxModal({ node }: { node: WorkspaceNode<"box"> }) {
    return <BaseDisplayModal node={node} />;
}