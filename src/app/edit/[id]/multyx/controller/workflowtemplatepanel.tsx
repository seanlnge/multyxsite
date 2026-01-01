"use client";

import ControlTab from "./tabs/workflow";
import ValuesTab from "./tabs/operations";
import ClientTab from "./tabs/player";
import TeamsTab from "./tabs/teams";
import TemplatesTab from "./tabs/templates";
import { useControl } from "./reducer";
import type { WorkspaceNode } from "../reducer/types";

type TeamNode = WorkspaceNode<"team">;
type TemplateNode = WorkspaceNode<"template">;

type Props = {
    teams: TeamNode[];
    templates: TemplateNode[];
};

export default function WorkflowTemplatePanel({ teams, templates }: Props) {
    const { state } = useControl();

    if (state.activeCategoryId === "workflow") {
        return <ControlTab activeSubcategoryId={state.activeSubcategoryId} />;
    }

    if (state.activeCategoryId === "operations") {
        return <ValuesTab activeSubcategoryId={state.activeSubcategoryId} />;
    }

    if (state.activeCategoryId === "player") {
        return <ClientTab />;
    }

    if (state.activeCategoryId === "teams") {
        return <TeamsTab teams={teams} activeSubcategoryId={state.activeSubcategoryId} />;
    }

    if (state.activeCategoryId === "templates") {
        return <TemplatesTab templates={templates} />;
    }

    return null;
}