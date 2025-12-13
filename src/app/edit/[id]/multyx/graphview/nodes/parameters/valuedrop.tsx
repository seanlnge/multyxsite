"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { ValueType, type Value } from "@edit/reducer/types";

export const MULTYX_VALUE_MIME = "application/x-multyx-value";

type ValueDropContextType = {
    hoveredTargetId: string | null;
    setHoveredTargetId: (id: string | null) => void;
    draggedValue: Value | null;
    setDraggedValue: (value: Value | null) => void;
};

const ValueDropContext = createContext<ValueDropContextType | undefined>(undefined);

export function ValueDropProvider({ children }: { children: React.ReactNode }) {
    const [hoveredTargetId, setHoveredTargetId] = useState<string | null>(null);
    const [draggedValue, setDraggedValue] = useState<Value | null>(null);

    // Defensive cleanup so we don't leave stale highlights around if the drag ends outside a target.
    useEffect(() => {
        const clear = () => {
            setHoveredTargetId(null);
            setDraggedValue(null);
        };
        window.addEventListener("dragend", clear);
        window.addEventListener("drop", clear);
        return () => {
            window.removeEventListener("dragend", clear);
            window.removeEventListener("drop", clear);
        };
    }, []);

    const value = useMemo(
        () => ({ hoveredTargetId, setHoveredTargetId, draggedValue, setDraggedValue }),
        [hoveredTargetId, draggedValue],
    );

    return <ValueDropContext.Provider value={value}>{children}</ValueDropContext.Provider>;
}

export function useValueDrop() {
    const ctx = useContext(ValueDropContext);
    if (!ctx) throw new Error("useValueDrop must be used within a ValueDropProvider");
    return ctx;
}

export function readDraggedValue(dataTransfer: DataTransfer | null): Value | null {
    try {
        if (!dataTransfer) return null;
        const raw = dataTransfer.getData(MULTYX_VALUE_MIME) || dataTransfer.getData("text/plain");
        if (!raw) return null;
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== "object") return null;
        
        // Minimal structural validation.
        const v = parsed as Partial<Value>;
        if (v.nodeType !== "value") return null;
        if (!ValueType.includes(v.type as Value["type"])) return null;
        if (typeof (v as any).isLiteral !== "boolean") return null;

        return parsed as Value;
    } catch {
        return null;
    }
}

export function replaceValueInPlace(target: Value, next: Value) {
    // Keep the object identity stable (lots of editor state relies on mutation),
    // but replace the shape completely.
    for (const key of Object.keys(target as any)) {
        delete (target as any)[key];
    }
    for (const [key, val] of Object.entries(next as any)) {
        (target as any)[key] = val;
    }
}