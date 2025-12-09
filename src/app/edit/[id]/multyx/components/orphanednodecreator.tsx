"use client";

import { NODE_TABS } from "../nodes/nodeInfo";
import type { NodeTabType } from "../reducer/types";
import { useEditor } from "../reducer/provider";

const TAB_ORDER: NodeTabType[] = ["events", "control", "loops", "other", "objects"];

type TabButtonProps = {
    tab: NodeTabType;
    active: boolean;
    onSelect: (tab: NodeTabType) => void;
};

function TabButton({ tab, active, onSelect }: TabButtonProps) {
    const tabInfo = NODE_TABS[tab];
    const Icon = tabInfo.icon;
    return (
        <button
            type="button"
            onClick={() => onSelect(tab)}
            className={`w-10 h-10 p-1 rounded-md flex flex-col items-center justify-center gap-0.5 text-[9px] font-semibold leading-tight transition ${
                active ? "ring-2 ring-offset-1 ring-offset-slate-100 ring-white/70 shadow-md" : "opacity-85 hover:opacity-100"
            } ${tabInfo.color} ${tabInfo.textColor}`}
        >
            <Icon className="h-3.5 w-3.5" />
            <span className="text-[9px] leading-none text-center">{tabInfo.label}</span>
        </button>
    );
}

export default function OrphanedNodeCreator() {
    const { state, editor } = useEditor();
    const activePaletteTab = state.activeNodeTab;

    return (
        <div className="w-12 h-full flex flex-col items-center gap-2 py-2">
            {TAB_ORDER.map((tab) => (
                <TabButton key={tab} tab={tab} active={tab === activePaletteTab} onSelect={editor.setActiveNodeTab} />
            ))}
        </div>
    );
}