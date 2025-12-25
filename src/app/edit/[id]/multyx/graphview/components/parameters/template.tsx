"use client";

import { useMemo } from "react";
import type { Value } from "@edit/reducer/types";
import { ValueParameterInfo } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";

const baseShape = "inline-flex items-center justify-center px-[8px] py-[2px] font-mono text-lg text-nowrap text-white";
const clip = { clipPath: "polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)" };

export function WrapPolygon({ children, highlighted }: { children: React.ReactNode; highlighted?: boolean }) {
    // Wrapper clip path angles are 1px deeper to maintain same angle (2px border / 2) = 1px diff
    const wrapperClip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" };
    return (
        <div className={`p-[2px] ${highlighted ? "bg-white" : ValueParameterInfo.template.bgColorDark}`} style={wrapperClip}>
            {children}
        </div>
    );
}

export function TemplateComponent({ label, variant, children }: { label?: React.ReactNode; variant?: "any" | "specific"; children?: React.ReactNode }) {
    const text = label ?? (variant === "specific" ? "Template (specific)" : "Template");
    return (
        <WrapPolygon>
            <div className={`${baseShape} ${ValueParameterInfo.template.bgColor}`} style={clip}>
                {children ?? <span className="font-semibold">{text}</span>}
            </div>
        </WrapPolygon>
    );
}

export function TemplateValueComponent({ value, inUse, highlighted }: { value: Value<"template">; inUse?: boolean; highlighted?: boolean }) {
    void inUse;
    const { state } = useEditor();

    const text = useMemo(() => {
        if (!value.isLiteral || !value.value) return "Template";

        // If literal is a node id, show its current name or type.
        const obj = state.nodes[value.value];
        if(obj?.nodeType === "template") {
            return obj.node.name;
        }

        return "Unknown Template";
    }, [state.nodes, value.isLiteral, value.isLiteral ? value.value : undefined]);

    return (
        <WrapPolygon highlighted={highlighted}>
            <div className={`${baseShape} ${ValueParameterInfo.template.bgColor}`} style={clip}>
                <span className="font-semibold">{text}</span>
            </div>
        </WrapPolygon>
    );
}