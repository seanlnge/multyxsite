import { auth } from "~/server/auth";
import { api, HydrateClient } from '~/trpc/server';
import NavigationBar from "~/app/components/navigation";
import Error404 from '~/app/pages/404';
import { DeployFlow } from "./deploy";
import { redirect } from "next/navigation";

export default async function Game({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if(!session) return redirect("/login");
    
    const id = parseInt((await params).id);
    
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, this game was not found",
        redirect: '/games'
    });

    const game = await api.game.get({ gameId: id });

    if(game == null) return Error404({
        message: "Unfortunately, this game was not found",
        redirect: '/games'
    });

    const workspace = await api.workspace.get({ gameId: id });

    if(workspace == null) return redirect("/game/edit/" + id);
    
    return (<main>
        <NavigationBar user={session?.user} />
        <div className="size-[72px]"></div>
        <DeployFlow game={game} workspace={workspace} />
    </main>);
}