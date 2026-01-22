"use client";

import { createContext, createElement, useContext, useEffect, useMemo, useReducer } from "react";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export type ControlCategoryId = "workflow" | "values" | "player" | "teams" | "entities" | "ui" | "presets";

export type ControlSubcategory = {
    id: string;
    label: string;
    color: string;
};

export type ControlCategory = {
    id: ControlCategoryId;
    label: string;
    icon: LucideIcon;
    color?: string;
    subcategories?: ControlSubcategory[];
};

type ControlState = {
    categories: ControlCategory[];
    activeCategoryId: ControlCategoryId;
    activeSubcategoryId?: string;
};

type ControlAction =
    | { type: "setCategories"; categories: ControlCategory[] }
    | { type: "setCategory"; categoryId: ControlCategoryId }
    | { type: "setSubcategory"; subcategoryId: string };

const ControlContext = createContext<{
    state: ControlState;
    dispatch: React.Dispatch<ControlAction>;
    selectCategory: (categoryId: ControlCategoryId) => void;
    selectSubcategory: (subcategoryId: string) => void;
} | null>(null);

function firstSubcategory(categories: ControlCategory[], categoryId: ControlCategoryId) {
    const category = categories.find((c) => c.id === categoryId);
    return category?.subcategories?.[0]?.id;
}

function normalizeState(state: ControlState): ControlState {
    const activeCategory =
        state.categories.find((c) => c.id === state.activeCategoryId)?.id ?? state.categories[0]?.id ?? "workflow";
    const subcategory = state.activeSubcategoryId ?? firstSubcategory(state.categories, activeCategory);
    return {
        ...state,
        activeCategoryId: activeCategory,
        activeSubcategoryId: subcategory,
    };
}

function controlReducer(state: ControlState, action: ControlAction): ControlState {
    switch (action.type) {
        case "setCategories": {
            const next: ControlState = {
                ...state,
                categories: action.categories,
            };
            return normalizeState(next);
        }
        case "setCategory": {
            const subcategory = firstSubcategory(state.categories, action.categoryId);
            return {
                ...state,
                activeCategoryId: action.categoryId,
                activeSubcategoryId: subcategory,
            };
        }
        case "setSubcategory":
            return { ...state, activeSubcategoryId: action.subcategoryId };
        default:
            return state;
    }
}

function buildInitialState(categories: ControlCategory[]): ControlState {
    const initialCategory = categories[0]?.id ?? "workflow";
    return normalizeState({
        categories,
        activeCategoryId: initialCategory,
        activeSubcategoryId: firstSubcategory(categories, initialCategory),
    });
}

export function ControlProvider({ categories, children }: { categories: ControlCategory[]; children: ReactNode }) {
    const [state, dispatch] = useReducer(controlReducer, categories, buildInitialState);

    useEffect(() => {
        dispatch({ type: "setCategories", categories });
    }, [categories]);

    const value = useMemo(
        () => ({
            state,
            dispatch,
            selectCategory: (categoryId: ControlCategoryId) => dispatch({ type: "setCategory", categoryId }),
            selectSubcategory: (subcategoryId: string) => dispatch({ type: "setSubcategory", subcategoryId }),
        }),
        [state]
    );

    return createElement(ControlContext.Provider, { value }, children);
}

export function useControl() {
    const ctx = useContext(ControlContext);
    if (!ctx) {
        throw new Error("useControl must be used within a ControlProvider");
    }
    return ctx;
}

