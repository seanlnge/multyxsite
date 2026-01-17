import { useMemo } from "react";
import { type Value, ValueParameterInfo } from "@edit/reducer/types";
import { useEditor } from "@edit/reducer/provider";

const baseShape = `inline-flex items-center justify-center font-mono text-white text-nowrap ${ValueParameterInfo.agent.bgColor}`;
const clip = { clipPath: "polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)" };

export function WrapPolygon({ children, highlighted }: { children: React.ReactNode; highlighted?: boolean }) {
    // Wrapper clip path angles are 1px deeper to maintain same angle (2px border / 2) = 1px diff
    const wrapperClip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" };
    return <div className={`p-[2px] ${highlighted ? "bg-white" : ValueParameterInfo.agent.bgColorDark}`} style={wrapperClip}>
        {children}
    </div>
}

export function AgentTemplateComponent({ label }: { label?: React.ReactNode }) {
    return (
        <WrapPolygon>
            <div className={`${baseShape} text-lg px-[8px] py-[2px]`} style={clip}>
                <span>{label ?? "Agent"}</span>
            </div>
        </WrapPolygon>
    );
}

export function AgentValueComponent({ value, inUse, highlighted, size }: { value: Value<"agent">; inUse?: boolean; highlighted?: boolean, size?: "sm" | "md" }) {
    void inUse;
    const { state } = useEditor();

    const text = useMemo(() => {
        if (!value.isLiteral || !value.value) return "Agent";

        const obj = state.nodes[value.value];
        if (obj?.nodeType === "player" || obj?.nodeType === "team") {
            return obj.node.name;
        }

        return "Unknown Agent";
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

