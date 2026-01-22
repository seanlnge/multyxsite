"use client";

import { useMemo } from "react";
import type { Value } from "@edit/reducer/types";
import { ValueParameterInfo } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white";
const clip = { clipPath: "polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)" };

export function WrapPolygon({ children, highlighted }: { children: React.ReactNode; highlighted?: boolean }) {
    const wrapperClip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" };
    return (
        <div className={`p-[2px] ${highlighted ? "bg-white" : ValueParameterInfo.ui.bgColorDark}`} style={wrapperClip}>
            {children}
        </div>
    );
}

export function UiComponent({ label, variant, children }: { label?: React.ReactNode; variant?: "any" | "specific"; children?: React.ReactNode }) {
    const text = label ?? (variant === "specific" ? "UI (specific)" : "UI");
    return (
        <WrapPolygon>
            <div className={`${baseShape} ${ValueParameterInfo.ui.bgColor} text-lg px-[8px] py-[2px]`} style={clip}>
                {children ?? <span className="font-semibold">{text}</span>}
            </div>
        </WrapPolygon>
    );
}

export function UiValueComponent({ value, inUse, highlighted, size }: { value: Value<"ui">; inUse?: boolean; highlighted?: boolean; size?: "sm" | "md" }) {
    void inUse;
    const { state } = useEditor();

    const text = useMemo(() => {
        if (!value.isLiteral || !value.value) return "UI";

        const obj = state.nodes[value.value];
        if (obj?.nodeType === "ui") {
            return obj.node.name;
        }

        return "Unknown UI";
    }, [state.nodes, value]);

    return (
        <WrapPolygon highlighted={highlighted}>
            <div className={`${baseShape} ${ValueParameterInfo.ui.bgColor} ${size === "sm" ? "text-xs px-[6px] py-px" : "text-lg px-[8px] py-[2px]"}`} style={clip}>
                <span className="font-semibold">{text}</span>
            </div>
        </WrapPolygon>
    );
}
