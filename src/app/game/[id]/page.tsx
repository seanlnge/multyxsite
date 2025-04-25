import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import NavigationBar from "~/app/components/navigation";
import Error404 from '~/app/pages/404';
import { GamePage } from "./game";

export default async function({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const id = parseInt((await params).id);
    
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, this game was not found",
        redirect: '/games'
    });

    const game = await api.game.get({ gameId: id, creator: true });
    if(game == null) return Error404({
        message: "Unfortunately, this game was not found",
        redirect: '/games'
    });

    const deployment = await api.deploy.getRunningDeployment({ gameId: id });

    return (<main>
        <NavigationBar user={session?.user} />
        <div className="size-[72px]"></div>
        <GamePage game={game} owner={session?.user.id == game.createdById} deployment={deployment} />
    </main>);
}