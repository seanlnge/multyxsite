import { useMemo } from "react";
import { type Value, ValueParameterInfo } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";

const baseShape = `inline-flex items-center justify-center px-[8px] py-[2px] font-mono text-nowrap text-lg text-white ${ValueParameterInfo.team.bgColor}`;
const clip = { clipPath: "polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)" };

export function WrapPolygon({ children, highlighted }: { children: React.ReactNode; highlighted?: boolean }) {
    // Wrapper clip path angles are 1px deeper to maintain same angle (2px border / 2) = 1px diff
    const wrapperClip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" };
    return <div className={`p-[2px] ${highlighted ? "bg-white" : ValueParameterInfo.team.bgColorDark}`} style={wrapperClip}>
        {children}
    </div>
}

export function TeamTemplateComponent({ label, variant }: { label?: React.ReactNode; variant?: "any" | "specific" }) {
    const text = label ?? (variant === "specific" ? "Team (specific)" : "Team");
    return (
        <WrapPolygon>
            <div className={baseShape} style={clip}>
                <span>{text}</span>
            </div>
        </WrapPolygon>
    );
}

export function TeamValueComponent({ value, inUse, highlighted }: { value: Value<"team">; inUse?: boolean; highlighted?: boolean }) {
    void inUse;
    const { state } = useEditor();

    const text = useMemo(() => {
        if (!value.isLiteral || !value.value) return "Team";

        const obj = state.nodes[value.value];
        if (obj?.nodeType === "team") {
            return obj.node.name;
        }

        return "Unknown Team";
    }, [state.nodes, value.isLiteral, value.isLiteral ? value.value : undefined]);

    return (
        <WrapPolygon highlighted={highlighted}>
            <div
                className={baseShape}
                style={clip}
            >
                <span className="font-semibold">{text}</span>
            </div>
        </WrapPolygon>
    );
}

