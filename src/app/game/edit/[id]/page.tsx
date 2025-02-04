import { auth } from "~/server/auth";
import { api } from '~/trpc/server';
import Error404 from '@/pages/404';
import { redirect } from "next/navigation";

export default async function({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if(!session) return redirect("/login");

    const id = parseInt((await params).id);
    if(Number.isNaN(id)) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });

    const game = await api.game.get({ gameId: id });

    if(game == null) return Error404({
        message: "Unfortunately, your game was not found",
        redirect: '/profile/games'
    });
    
    return (<main>
        <div>
            <h1>{game.name}</h1>
            <p>{game.createdAt.toDateString()}</p>
        </div>
    </main>);
}