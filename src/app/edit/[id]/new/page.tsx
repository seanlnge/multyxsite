import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import Error404 from '@/pages/404';
import { redirect } from "next/navigation";
import Navigation from "~/app/components/navigation";
import { CodeEditor } from "./editor";
import { EditFooter } from "./footer";

export default async function({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if(!session) return redirect("/login");

    const id = parseInt((await params).id);
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });
    
    const game = await api.game.get({ gameId: id, creator: true });
    const workspace = await api.workspace.get({ gameId: id });

    if(!game || !workspace || game.createdById !== session.user.id) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });

    return (
        <main className="overflow-hidden">
            <Navigation user={session.user} />
            <div className="size-16"></div>
            <CodeEditor workspace={workspace} />
            <EditFooter game={game} />
        </main>
    );
}