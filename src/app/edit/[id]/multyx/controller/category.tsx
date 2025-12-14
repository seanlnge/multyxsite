"use client";

import { useControl } from "./reducer";

export default function CategorySelector() {
    const { state, selectCategory } = useControl();

    return (
        <div className="w-20 bg-slate-100 dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 flex flex-col gap-2 py-2">
            {state.categories.map((category) => {
                const active = state.activeCategoryId === category.id;
                return (
                    <div key={category.id} className="flex flex-col items-center gap-2 px-2">
                        <button
                            className={`w-full aspect-square rounded-md border flex flex-col items-center justify-center gap-1 p-1 text-xs transition
                                ${active ? "bg-slate-300/80 dark:bg-slate-800 border-slate-400" : "bg-slate-200 dark:bg-slate-900 border-transparent"}
                                hover:bg-slate-300 dark:hover:bg-slate-800`}
                            onClick={() => selectCategory(category.id)}
                        >
                            <category.icon className="w-5 h-5 text-slate-700 dark:text-slate-200" />
                            <span className="text-[10px] leading-none text-slate-700 dark:text-slate-200 text-center">{category.label}</span>
                        </button>
                        
                    </div>
                );
            })}
        </div>
    );
}