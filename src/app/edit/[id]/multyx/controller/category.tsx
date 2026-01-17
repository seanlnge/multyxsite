"use client";

import { useControl } from "./reducer";

export default function CategorySelector() {
    const { state, selectCategory } = useControl();

    return (
        <div className="w-16 bg-slate-100 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 flex flex-col gap-2 py-2 shrink-0">
            {state.categories.map((category) => {
                const active = state.activeCategoryId === category.id;
                const color = category.color ?? "bg-slate-500";
                return (
                    <div key={category.id} className="flex flex-col items-center gap-2 px-2">
                        <button
                            className={`w-full h-14 rounded-md border flex flex-col items-center justify-center gap-1 p-1 text-xs transition-all
                                ${active 
                                    ? `${color} border-transparent text-white shadow-md scale-105` 
                                    : "bg-slate-200 dark:bg-slate-900 border-transparent text-slate-700 dark:text-slate-400"}
                                hover:bg-slate-300 dark:hover:bg-slate-800 hover:scale-105`}
                            onClick={() => selectCategory(category.id)}
                            title={category.label}
                        >
                            <category.icon className={`w-5 h-5 ${active ? "text-white" : "text-slate-700 dark:text-slate-200"}`} />
                            <span className={`text-[9px] font-bold uppercase tracking-tighter leading-none text-center ${active ? "text-white" : "text-slate-700 dark:text-slate-200"}`}>
                                {category.label}
                            </span>
                        </button>
                    </div>
                );
            })}
        </div>
    );
}