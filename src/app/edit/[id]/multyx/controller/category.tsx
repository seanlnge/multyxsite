"use client";

import { useControl } from "./reducer";

export default function CategorySelector() {
    const { state, selectCategory, selectSubcategory } = useControl();

    return (
        <div className="w-20 bg-slate-100 dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 flex flex-col gap-2 py-2">
            {state.categories.map((category) => {
                const active = state.activeCategoryId === category.id;
                return (
                    <div key={category.id} className="flex flex-col items-center gap-2 px-2">
                        <button
                            className={`w-full rounded-md border text-xs flex flex-col items-center justify-center gap-1 py-2 transition
                                ${active ? "bg-slate-300/80 dark:bg-slate-800 border-slate-400" : "bg-slate-200 dark:bg-slate-900 border-transparent"}
                                hover:bg-slate-300 dark:hover:bg-slate-800`}
                            onClick={() => selectCategory(category.id)}
                        >
                            <div className="w-9 h-9 rounded-md bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
                                <category.icon className="w-5 h-5 text-slate-700 dark:text-slate-200" />
                            </div>
                            <span className="text-[11px] text-slate-700 dark:text-slate-200 text-center">{category.label}</span>
                        </button>
                        {active && category.subcategories && category.subcategories.length > 0 && (
                            <div className="flex flex-col gap-1 w-full">
                                {category.subcategories.map((sub) => {
                                    const subActive = state.activeSubcategoryId === sub.id;
                                    return (
                                        <button
                                            key={sub.id}
                                            className={`w-full rounded-sm border text-[11px] flex items-center gap-2 px-2 py-1 transition
                                                ${subActive ? "bg-white text-slate-900 border-slate-300 shadow-sm" : "bg-slate-200/70 text-slate-700 border-transparent hover:bg-slate-300"}`}
                                            onClick={() => selectSubcategory(sub.id)}
                                        >
                                            <span className={`w-2 h-2 rounded-full ${sub.color}`} />
                                            <span className="truncate text-left">{sub.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}