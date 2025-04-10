"use client";

import type { Game } from "~/server/db/schema";
import Link from "next/link";
import { Button } from "~/app/components/ui/button";
import { api } from "~/trpc/react";
import { Settings } from "lucide-react";
import { TimeToString } from "~/lib/utils";
import { useRouter } from "next/navigation";

export function GamePage({ game, owner }: { game: Game, owner: boolean }) {
    const router = useRouter();
    const { data: deployment } = api.deploy.get.useQuery({
        gameId: game.id
    }, {
        enabled: !!game.deployment,
        refetchInterval: 3000
    });
    
    return <>
        <div className="bg-[url(/gradient_dream.png)] bg-fixed bg-cover bg-center h-[60vh] flex flex-col w-full">
            { owner && game.deployment && <div className="p-4 ml-auto">
                <Button variant="link" className="text-m-white hover:text-m-accent-light" onClick={() => router.push("/game/" + game.id + "/settings")}>
                    <Settings className="size-6" />
                </Button>
            </div>}
            <div className="flex-1 flex flex-col gap-6 pl-24 justify-center">
                <h1 className="text-4xl font-bold text-m-white">
                    <Link href={"/profile/" + (encodeURIComponent(game.creator?.displayName ?? "0"))} className="text-m-primary-ultralight">{game.creator?.displayName ?? "anon"}</Link> / {game.name}
                </h1>
                <p className="text-m-white">{game.description}</p>
                <Link href={"/play/" + game.id}><Button className="bg-m-primary-light">Join game</Button></Link>
            </div>
            { deployment ?
                <div className="p-4 flex flex-row gap-4 ml-auto mt-auto text-m-white text-sm">
                    { game.deployTime && <p>Deployed at {TimeToString(game.deployTime)}</p> }
                    <p>{deployment.vCPU} vCPUs</p>
                    <p>{deployment.gbRAM} GBs RAM</p>
                    <p>{game.tags?.map(t => t.tag).join(", ")}</p>
                </div>
            :
                <div className="p-4 flex flex-row gap-4 ml-auto mt-auto text-m-white text-sm">
                    <p>Created {TimeToString(game.createdAt)}</p>
                    <p>Last updated at {TimeToString(game.updatedAt)}</p>
                </div>
            }
        </div>
    </>;
}