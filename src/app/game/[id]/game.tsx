"use client";

import type { Game, User } from "~/server/db/schema";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "~/app/components/ui/button";

export default function GamePage({ creatorName, game }: { creatorName?: string, game: Game }) {
    const router = useRouter();

    return <>
        <div className="bg-[url(/hero_bg.png)] h-[60vh] p-32 flex flex-col">
            <div className="flex flex-col gap-6">
                <h1 className="text-4xl font-bold text-m-white">
                    <Link href={"/profile/" + (encodeURIComponent(creatorName ?? "0"))} className="text-m-primary-ultralight">{creatorName ?? "anon"}</Link> / {game.name}
                </h1>
                <p className="text-m-white">{game.description}</p>
                <Link href={"/play/" + game.id}><Button className="bg-m-primary-light">Join Game</Button></Link>
            </div>
        </div>
    </>;
}