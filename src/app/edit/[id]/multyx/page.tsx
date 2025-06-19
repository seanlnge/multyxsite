import Navigation from "~/app/components/navigation";
import { CodeEditor } from "./editor";
import { EditFooter } from "./footer";
import { Game, Workspace } from "~/server/db/schema";
import { Session } from "next-auth";

export async function MultyxEditor({ session, workspace, game }: { session: Session, workspace: Workspace, game: Game }) {    
    return (
        <main className="overflow-hidden">
            <Navigation user={session.user} />
            <div className="size-16"></div>
            <CodeEditor workspace={workspace} />
            <EditFooter game={game} />
        </main>
    );
}