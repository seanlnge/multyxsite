import Navigation from "~/app/components/navigation";
import { MainEditor } from "./editor";
import { EditFooter } from "./footer";
import type { Game, Workspace } from "~/server/db/schema";
import type { Session } from "next-auth";
import { api } from "~/trpc/server";
import { ClientEditorProvider } from "./reducer/provider";

export default async function MultyxEditorPage({ session, workspace, game }: { session: Session, workspace: Workspace, game: Game }) {
    const codes = await api.workspace.getPresignedCodes({ gameId: workspace.gameId });
    if(!workspace.nodes) return <div>Loading...</div>;
    const nodes = workspace.nodes;

    return (
        <main className="overflow-hidden flex flex-col h-screen">
            <Navigation user={session.user} />
            <ClientEditorProvider workspace={{ nodes, gameId: workspace.gameId }} codes={codes}>
                <MainEditor />
                <EditFooter game={game} />
            </ClientEditorProvider>
        </main>
    );
}