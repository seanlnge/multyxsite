"use client";

import { useMemo } from "react";
import type { Value } from "@edit/reducer/types";
import { ValueParameterInfo } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";

const baseShape = "inline-flex items-center justify-center font-mono text-nowrap text-white";
const clip = { clipPath: "polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)" };

export function WrapPolygon({ children, highlighted }: { children: React.ReactNode; highlighted?: boolean }) {
    // Wrapper clip path angles are 1px deeper to maintain same angle (2px border / 2) = 1px diff
    const wrapperClip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" };
    return (
        <div className={`p-[2px] ${highlighted ? "bg-white" : ValueParameterInfo.function.bgColorDark}`} style={wrapperClip}>
            {children}
        </div>
    );
}

export function FunctionTemplateComponent({ label, variant }: { label?: React.ReactNode; variant?: "any" | "specific" }) {
    const text = label ?? (variant === "specific" ? "Function (specific)" : "Function");
    return (
        <WrapPolygon>
            <div className={`${baseShape} ${ValueParameterInfo.function.bgColor} text-lg px-[8px] py-[2px]`} style={clip}>
                <span className="font-semibold">{text}</span>
            </div>
        </WrapPolygon>
    );
}

export function FunctionValueComponent({ value, inUse, highlighted, size }: { value: Value<"function">; inUse?: boolean; highlighted?: boolean, size?: "sm" | "md" }) {
    void inUse;
    const { state } = useEditor();

    const text = useMemo(() => {
        if (!value.isLiteral) return "Function";
        if (typeof value.value !== "string" || !value.value) return "Function";

        // If literal is a node id, show its current name or type.
        const maybe = state.nodes[value.value];
        if (maybe?.nodeType === "workflow" && maybe.type === "describe") {
            const param = maybe.parameters?.[0];
            if (param && param.nodeType === "variable") {
                const meta = maybe.variables?.[param.variableId];
                if (meta?.name) return meta.name;
            }
            return "Function";
        }

        // Back-compat: literal might store a display name.
        return value.value;
    }, [state.nodes, value]);

    return (
        <WrapPolygon highlighted={highlighted}>
            <div className={`${baseShape} ${ValueParameterInfo.function.bgColor} ${size === "sm" ? "text-xs px-[6px] py-px" : "text-lg px-[8px] py-[2px]"}`} style={clip}>
                <span className="font-semibold">{text}</span>
            </div>
        </WrapPolygon>
    );
}