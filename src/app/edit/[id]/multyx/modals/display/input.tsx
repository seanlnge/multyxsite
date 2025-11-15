"use client";

import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";
import { useEditor } from "~/app/edit/[id]/multyx/reducer/provider";
import BaseDisplayModal from "./base";
import { AccordionItem, AccordionTrigger, AccordionContent } from "~/app/components/ui/accordion";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { Checkbox } from "~/app/components/ui/checkbox";

export default function InputModal({ node }: { node: WorkspaceNode<"input"> }) {
    const { editor } = useEditor();

    const updateInputProperty = (field: string, value: string | number | boolean | undefined) => {
        editor.updateNode(node.nodeId, {
            node: {
                [field]: value
            }
        });
    };

    const propertiesSection = (
        <AccordionItem key="properties" value="properties">
            <AccordionTrigger className="font-semibold text-lg">Properties</AccordionTrigger>
            <AccordionContent>
                <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Type</span>
                        <Select
                            value={node.node.type}
                            onValueChange={(value) => updateInputProperty('type', value)}
                        >
                            <SelectTrigger className="w-[180px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="text">Text</SelectItem>
                                <SelectItem value="number">Number</SelectItem>
                                <SelectItem value="email">Email</SelectItem>
                                <SelectItem value="password">Password</SelectItem>
                                <SelectItem value="tel">Tel</SelectItem>
                                <SelectItem value="url">URL</SelectItem>
                                <SelectItem value="search">Search</SelectItem>
                                <SelectItem value="date">Date</SelectItem>
                                <SelectItem value="time">Time</SelectItem>
                                <SelectItem value="datetime-local">DateTime Local</SelectItem>
                                <SelectItem value="month">Month</SelectItem>
                                <SelectItem value="week">Week</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Placeholder</span>
                        <Input
                            type="text"
                            value={String(node.node.placeholder ?? '')}
                            onChange={(e) => updateInputProperty('placeholder', e.target.value)}
                            className="w-[180px]"
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Value</span>
                        <Input
                            type="text"
                            value={String(node.node.value ?? '')}
                            onChange={(e) => updateInputProperty('value', e.target.value)}
                            className="w-[180px]"
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Disabled</span>
                        <Checkbox
                            checked={node.node.disabled}
                            onCheckedChange={(checked) => updateInputProperty('disabled', checked)}
                        />
                    </div>
                </div>
            </AccordionContent>
        </AccordionItem>
    );

    return (
        <BaseDisplayModal 
            node={node} 
            extraSections={[propertiesSection]}
            defaultOpenSections={["properties", "position", "style", "actions"]}
        />
    );
}
