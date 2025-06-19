import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import Error404 from '@/pages/404';
import { redirect } from "next/navigation";
import { MultyxEditor } from "./multyx/page";
import { TraditionalEditor } from "./traditional/page";

export default async function({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if(!session) return redirect("/login");

    const id = parseInt((await params).id);
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });

    const workspace = await api.workspace.get({ gameId: id });
    if(!workspace) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });

    const game = await api.game.get({ gameId: id, creator: true });
    if(!game) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });

    if(workspace.ide === 'multyx') {
        return <MultyxEditor session={session} workspace={workspace} game={game} />;
    } else {
        return <TraditionalEditor session={session} workspace={workspace} game={game} />;
    }
}