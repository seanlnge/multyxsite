"use client";

import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import BaseDisplayModal from "./base";
import { AccordionItem, AccordionTrigger, AccordionContent } from "~/app/components/ui/accordion";
import { Input } from "~/app/components/ui/input";

export default function ImageModal({ node }: { node: WorkspaceNode<"image"> }) {
    const { state, editor } = useEditor();
    
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;

    const updateSrc = (value: string) => {
        editor.updateNode(node.nodeId, {
            node: {
                src: value
            }
        });
    };

    const contentSection = (
        <AccordionItem key="content" value="content">
            <AccordionTrigger className="font-semibold text-lg">Content</AccordionTrigger>
            <AccordionContent>
                <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Source URL</span>
                        <Input
                            type="text"
                            value={node.node.src}
                            onChange={(e) => updateSrc(e.target.value)}
                            className="w-[180px]"
                            placeholder="https://..."
                        />
                    </div>
                </div>
            </AccordionContent>
        </AccordionItem>
    );

    return (
        <BaseDisplayModal 
            node={node} 
            extraSections={[contentSection]}
            defaultOpenSections={["content", "position", "style", "actions"]}
        />
    );
}
