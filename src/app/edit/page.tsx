import { api } from '~/trpc/server';
import { TemporaryMultyxEditorPage } from "./[id]/multyx/fullpage";
import type { Workspace } from "~/server/db/schema";

export default async function EditPage() {
    const workspace = await api.workspace.getTemporary() as Workspace;

    return <TemporaryMultyxEditorPage workspace={workspace} />;
}