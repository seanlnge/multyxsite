"use client";

import ControlTab from "./tabs/workflow";
import ValuesTab from "./tabs/operations";
import ClientTab from "./tabs/player";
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

    if (state.activeCategoryId === "objects") {
        return <ObjectsTab objects={objects} activeSubcategoryId={state.activeSubcategoryId} />;
    }

    return null;
}