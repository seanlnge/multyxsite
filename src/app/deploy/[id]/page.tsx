import * as aws from "@pulumi/aws";
import * as pulumi from "@pulumi/pulumi";

import { auth } from "~/server/auth";
import { api, HydrateClient } from '~/trpc/server';
import NavigationBar from "~/app/_components/navigation";
import Error404 from '~/app/_pages/404';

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