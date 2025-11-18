import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import Error404 from '~/app/pages/404';
import { redirect } from "next/navigation";
import MultyxEditorPage from "./multyx/fullpage";
import type { Workspace } from "~/server/db/schema";

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if(!session) return redirect("/login");

    const id = parseInt((await params).id);
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });

    const workspace = await api.workspace.get({ gameId: id }) as Workspace;
    if(!workspace) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });

    const game = await api.game.get({ gameId: id, creator: true });
    if(!game) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });

    const codes = await api.workspace.getPresignedCodes({ gameId: workspace.gameId });

    return <MultyxEditorPage session={session} workspace={workspace} game={game} codes={codes} />;
}