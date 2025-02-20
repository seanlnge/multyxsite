import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import NavigationBar from "~/app/components/navigation";
import Error404 from '~/app/pages/404';
import { Spinner } from "~/app/components/ui/spinner";

export default async function Game({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const id = parseInt((await params).id);
    
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, this game not found",
        redirect: '/games'
    });

    const game = await api.game.get({ gameId: id });

    if(game == null) return Error404({
        message: "Unfortunately, this game not found",
        redirect: '/games'
    });
    
    return (<main>
        <NavigationBar user={session?.user} />
        {game == null ? <Spinner /> : <div className="flex flex-col">
            <div className="flex flex-row justify-start">
                <h1>{game.name}</h1>
                <p>{game.description}</p>
            </div>

        </div>}
    </main>);
}