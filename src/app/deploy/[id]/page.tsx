import { auth } from "~/server/auth";
import { api, HydrateClient } from '~/trpc/server';
import NavigationBar from "~/app/components/navigation";
import Error404 from '~/app/pages/404';
import { DeployFlow } from "./deploy";

export default async function Game({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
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
    
    return (<main>
        <NavigationBar user={session?.user} />
        <DeployFlow game={game} />
    </main>);
}