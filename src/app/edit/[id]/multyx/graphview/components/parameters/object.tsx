"use client";

import type { Value } from "@edit/reducer/types";

const baseShape = "inline-flex items-center justify-center px-[8px] py-[2px] font-mono text-lg text-nowrap text-white bg-indigo-500";
const clip = { clipPath: "polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)" };

export function WrapPolygon({ children, highlighted }: { children: React.ReactNode; highlighted?: boolean }) {
    // Wrapper clip path angles are 1px deeper to maintain same angle (2px border / 2) = 1px diff
    const wrapperClip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" };
    return <div className={`p-[2px] ${highlighted ? "bg-white" : "bg-[#4e4ccc]"}`} style={wrapperClip}>
        {children}
    </div>
}

export function ObjectTemplateComponent({ label, variant }: { label?: string; variant?: "any" | "specific" }) {
    const text = label ?? (variant === "specific" ? "Object (specific)" : "Object");
    return (
        <WrapPolygon>
            <div className={baseShape} style={clip}>
                <span>{text}</span>
            </div>
        </WrapPolygon>
    );
}

export function ObjectValueComponent({ value, inUse }: { value: Value<"object">; inUse?: boolean }) {
    void inUse;

    const text = value.isLiteral && typeof value.value === "string" && value.value ? value.value : "Object";

    return (
        <WrapPolygon highlighted={false}>
            <div
                className={baseShape}
                style={clip}
            >
                <span>{text}</span>
            </div>
        </WrapPolygon>
    );
}

