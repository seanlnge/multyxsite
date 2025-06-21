import Navigation from "~/app/components/navigation";
import { CodeEditor } from "./editor";
import { EditFooter } from "./footer";
import { Game, Workspace } from "~/server/db/schema";
import { Session } from "next-auth";
import { api } from "~/trpc/server";

export async function MultyxEditor({ session, workspace, game }: { session: Session, workspace: Workspace, game: Game }) {    
    const nodes = await api.workspace.getPresignedNodeflow({ gameId: workspace.gameId });

    return (
        <main className="overflow-hidden">
            <Navigation user={session.user} />
            <div className="size-16"></div>
            <CodeEditor workspace={workspace} nodes={nodes} />
            <EditFooter game={game} />
        </main>
    );
}