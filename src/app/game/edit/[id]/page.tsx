import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import Error404 from '@/pages/404';
import { redirect } from "next/navigation";
import Navigation from "~/app/components/navigation";
import { CodeEditor } from "./editor";
import { EditFooter } from "./footer";
import Error500 from "~/app/pages/500";

export default async function({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if(!session) return redirect("/login");

    const id = parseInt((await params).id);
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });
    
    const game = await api.game.get({ gameId: id });
    if(game == null || game.createdById !== session.user.id) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });

    let workspace = await api.workspace.get({ gameId: id });    
    if(workspace == null) {
        const response = await api.workspace.create({ gameId: id });
        if(!response || response.error || !response.workspace) return Error500({
            message: response?.error ?? "Could not create workspace",
            redirect: '/profile/games'
        });
        
        workspace = response.workspace;
    }

    return (
        <main className="overflow-hidden">
            <Navigation user={session.user} />
            <CodeEditor workspace={workspace} user={session.user} />
            <EditFooter user={session.user} game={game} />
        </main>
    );
}