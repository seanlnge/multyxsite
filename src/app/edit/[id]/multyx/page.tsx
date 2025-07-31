import Navigation from "~/app/components/navigation";
import { MainEditor } from "./editor";
import { EditFooter } from "./footer";
import { Game, Workspace } from "~/server/db/schema";
import { Session } from "next-auth";
import { api } from "~/trpc/server";
import { ClientEditorProvider } from "./reducer/provider";

export async function MultyxEditor({ session, workspace, game }: { session: Session, workspace: Workspace, game: Game }) {
    const codes = await api.workspace.getPresignedCodes({ gameId: workspace.gameId }) as { [key: string]: string };
    console.log(codes, workspace);

    return (
        <main className="overflow-hidden flex flex-col h-screen">
            <Navigation user={session.user} />
            <ClientEditorProvider workspace={workspace} codes={codes}>
                <MainEditor />
                <EditFooter game={game} />
            </ClientEditorProvider>
        </main>
    );
}