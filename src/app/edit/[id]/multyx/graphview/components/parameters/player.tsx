import { useMemo } from "react";
import { type Value, ValueParameterInfo } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";

const baseShape = `inline-flex items-center justify-center font-mono text-nowrap text-white ${ValueParameterInfo.player.bgColor}`;
const clip = { clipPath: "polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)" };

export function WrapPolygon({ children, highlighted }: { children: React.ReactNode, highlighted?: boolean }) {
    // Wrapper clip path angles are 1px deeper to maintain same angle (2px taller triangle = 1px diff avg)
    const wrapperClip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" };
    return <div className={`p-[2px] ${highlighted ? "bg-white" : ValueParameterInfo.player.bgColorDark}`} style={wrapperClip}>
        {children}
    </div>
}

export function PlayerTemplateComponent({ label }: { label?: React.ReactNode }) {
    return (
        <WrapPolygon>
            <div className={`${baseShape} text-lg px-[8px] py-[2px]`} style={clip}>
                <span>{label ?? "Player"}</span>
            </div>
        </WrapPolygon>
    );
}

export function PlayerValueComponent({ value, inUse, highlighted, size }: { value: Value<"player">; inUse?: boolean; highlighted?: boolean, size?: "sm" | "md" }) {
    void inUse;
    const { state } = useEditor();

    const text = useMemo(() => {
        if (!value.isLiteral || !value.value) return "Player";

        const obj = state.nodes[value.value];
        if (obj?.nodeType === "player") {
            return obj.node.name;
        }

        return "Unknown Player";
    }, [state.nodes, value]);

    return (
        <WrapPolygon highlighted={highlighted}>
            <div
                className={`${baseShape} ${size === "sm" ? "text-xs px-[6px] py-px" : "text-lg px-[8px] py-[2px]"}`}
                style={clip}
            >
                <span className="font-semibold">{text}</span>
            </div>
        </WrapPolygon>
    );
}

