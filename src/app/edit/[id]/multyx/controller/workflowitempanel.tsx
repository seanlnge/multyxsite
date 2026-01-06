"use client";

import ControlTab from "./tabs/workflow";
import ValuesTab from "./tabs/operations";
import ClientTab from "./tabs/player";
import TeamsTab from "./tabs/teams";
import EntitiesTab from "./tabs/entities";
import PresetsTab from "./tabs/presets";
import VariablesTab from "./tabs/variables";
import { useControl } from "./reducer";
import type { WorkspaceNode } from "../reducer/types";

type TeamNode = WorkspaceNode<"team">;
type EntityNode = WorkspaceNode<"entity">;

type Props = {
    teams: TeamNode[];
    entities: EntityNode[];
};

export default function WorkflowItemPanel({ teams, entities }: Props) {
    const { state } = useControl();

    if (state.activeCategoryId === "workflow") {
        return <ControlTab activeSubcategoryId={state.activeSubcategoryId} />;
    }

    if (state.activeCategoryId === "values") {
        return <ValuesTab activeSubcategoryId={state.activeSubcategoryId} />;
    }

    if (state.activeCategoryId === "player") {
        return <ClientTab />;
    }

    if (state.activeCategoryId === "teams") {
        return <TeamsTab teams={teams} activeSubcategoryId={state.activeSubcategoryId} />;
    }

    const categoryId = state.activeCategoryId;
    if (categoryId === "variables") {
        return <VariablesTab />;
    }

    if (categoryId === "entities") {
        return <EntitiesTab entities={entities} />;
    }

    if (state.activeCategoryId === "presets") {
        return <PresetsTab />;
    }

    return null;
}