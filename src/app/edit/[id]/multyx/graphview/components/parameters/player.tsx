import { useRef } from "react";
import { useEditor } from "@edit/reducer/provider";
import { randomUUID } from "@edit/utils";
import type { Value } from "@edit/reducer/types";
import { readDraggedValue, replaceValueInPlace, useValueDrop } from "./valuedrop";
import { useValueOwnerNodeId } from "./valueowner";

const baseShape = "inline-flex items-center justify-center px-[8px] py-[2px] font-mono text-lg text-nowrap text-white bg-rose-500";
const clip = { clipPath: "polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)" };

export function WrapPolygon({ children, highlighted }: { children: React.ReactNode, highlighted?: boolean }) {
    // Wrapper clip path angles are 1px deeper to maintain same angle (2px taller triangle = 1px diff avg)
    const wrapperClip = { clipPath: "polygon(13px 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 13px 100%, 0 50%)" };
    return <div className={`p-[2px] ${highlighted ? "bg-white" : "bg-[#cc1a45]"}`} style={wrapperClip}>
        {children}
    </div>
}

export function PlayerTemplateComponent({ label }: { label?: string }) {
    return (
        <WrapPolygon>
            <div className={baseShape} style={clip}>
                <span>{label ?? "Player"}</span>
            </div>
        </WrapPolygon>
    );
}

export function PlayerValueComponent({ value, inUse }: { value: Value<"player">; inUse?: boolean }) {
    const { editor } = useEditor();
    const { hoveredTargetId, setHoveredTargetId, draggedValue } = useValueDrop();
    const targetIdRef = useRef<string>(randomUUID());
    const ownerNodeId = useValueOwnerNodeId();

    const highlighted = hoveredTargetId === targetIdRef.current;

    const onDragOver = (e: React.DragEvent) => {
        if (!inUse) return;
        const draggedType = draggedValue?.type;
        if (!draggedType || draggedType !== value.type) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "copy";
        setHoveredTargetId(targetIdRef.current);
    };

    const onDragLeave = () => {
        if (hoveredTargetId === targetIdRef.current) setHoveredTargetId(null);
    };

    const onDrop = (e: React.DragEvent) => {
        if (!inUse) return;
        const dragged = readDraggedValue(e.dataTransfer) ?? draggedValue;
        if (!dragged || dragged.type !== value.type) return;
        e.preventDefault();
        e.stopPropagation();
        replaceValueInPlace(value as unknown as Value, dragged);
        setHoveredTargetId(null);
        if (ownerNodeId) editor.updateNode(ownerNodeId, {} as never);
    };

    return (
        <WrapPolygon highlighted={highlighted}>
            <div
                className={baseShape}
                style={clip}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
            >
                <span>{value.isLiteral && typeof value.value === "string" ? value.value : "Player"}</span>
            </div>
        </WrapPolygon>
    );
}

