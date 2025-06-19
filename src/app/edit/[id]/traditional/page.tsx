
import Navigation from "~/app/components/navigation";
import { CodeEditor } from "./editor";
import { EditFooter } from "./footer";
import { GenerateWorkspace } from "./filestore";
import { Game, Workspace } from "~/server/db/schema";
import { api } from "~/trpc/server";
import { Session } from "next-auth";

export async function TraditionalEditor({ session, workspace, game }: { session: Session, workspace: Workspace, game: Game }) {
    const fileStore = await api.workspace.getFileStore({ gameId: workspace.gameId });
    const generatedWorkspace = { gameId: workspace.gameId, ...(await GenerateWorkspace(fileStore)) };

    return (
        <main className="overflow-hidden">
            <Navigation user={session.user} />
            <div className="size-16"></div>
            <CodeEditor workspace={generatedWorkspace} />
            <EditFooter game={game} />
        </main>
    );
}