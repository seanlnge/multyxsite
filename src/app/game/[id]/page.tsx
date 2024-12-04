import { auth } from "~/server/auth";
import { api, HydrateClient } from '~/trpc/server';
import GameNotFound from "~/app/game/notfound/page";
import NavigationBar from "~/app/_components/navigation";

export default async function Game({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    const id = parseInt((await params).id);
    
    if(Number.isNaN(id)) return GameNotFound();

    const game = await api.game.get({ gameId: id });

    if(game == null) return GameNotFound();

    return (
        <HydrateClient>
            <main>
                <NavigationBar signedIn={!!session?.user} />
                <div>
                    <h1>{game.name}</h1>
                    <p>{game.createdAt.toDateString()}</p>
                </div>
            </main>
        </HydrateClient>
    );
}