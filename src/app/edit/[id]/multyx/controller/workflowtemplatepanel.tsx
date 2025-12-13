"use client";

import ControlTab from "./tabs/ControlTab";
import ValuesTab from "./tabs/values";
import MethodsTab from "./tabs/MethodsTab";
import ClientTab from "./tabs/ClientTab";
import TeamsTab from "./tabs/teams";
import ObjectsTab from "./tabs/objects";
import { useControl } from "./reducer";
import type { WorkspaceNode } from "../reducer/types";

type TeamNode = WorkspaceNode<"team">;
type ObjectNode = WorkspaceNode<"object">;

type Props = {
    teams: TeamNode[];
    objects: ObjectNode[];
};

export default function WorkflowTemplatePanel({ teams, objects }: Props) {
    const { state } = useControl();

    if (state.activeCategoryId === "control") {
        return <ControlTab activeSubcategoryId={state.activeSubcategoryId} />;
    }

    if (state.activeCategoryId === "values") {
        return <ValuesTab activeSubcategoryId={state.activeSubcategoryId} />;
    }

    if (state.activeCategoryId === "methods") {
        return <MethodsTab />;
    }

    if (state.activeCategoryId === "client") {
        return <ClientTab />;
    }

    if (state.activeCategoryId === "teams") {
        return <TeamsTab teams={teams} activeSubcategoryId={state.activeSubcategoryId} />;
    }

    if (state.activeCategoryId === "objects") {
        return <ObjectsTab objects={objects} activeSubcategoryId={state.activeSubcategoryId} />;
    }

    return null;
}