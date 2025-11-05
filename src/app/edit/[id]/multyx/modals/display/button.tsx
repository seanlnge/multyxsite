"use client";

import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import BaseDisplayModal from "./base";
import { AccordionItem, AccordionTrigger, AccordionContent } from "~/app/components/ui/accordion";
import { Input } from "~/app/components/ui/input";

export default function ButtonModal({ node }: { node: WorkspaceNode<"button"> }) {
    const { state, editor } = useEditor();
    
    // If the current node is not the node, return null
    if(!state.currentNode || state.currentNode.nodeId != node.nodeId) return null;

    const updateText = (value: string) => {
        editor.updateNode(node.nodeId, {
            node: {
                text: value
            }
        });
    };

    const contentSection = (
        <AccordionItem key="content" value="content">
            <AccordionTrigger className="font-semibold text-lg">Content</AccordionTrigger>
            <AccordionContent>
                <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Text</span>
                        <Input
                            type="text"
                            value={node.node.text}
                            onChange={(e) => updateText(e.target.value)}
                            className="w-[180px]"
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
