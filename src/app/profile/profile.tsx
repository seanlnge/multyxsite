"use client";

import Link from "next/link";
import type { Game, User } from "~/server/db/schema";
import { Button } from "../components/ui/button";
import { Code2, Rocket } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";

export default function ProfilePage({ user }: { user: User }) {
    const router = useRouter();
    const games = api.game.getFromUser.useQuery({ userId: user.id });

    return <>
        <div className="bg-[url(/hero_bg.png)] h-[50vh] p-32">
            <div className="flex-1 flex flex-row gap-4 items-center">
                <h1 className="text-m-white text-4xl font-light">Hello, <span className="text-m-accent font-extrabold">{user.displayName}</span></h1>
            </div>
        </div>
        <div className="h-full p-32 bg-m-white flex flex-col">
            <h1 className="text-m-black text-4xl font-bold pb-8">Your Games</h1>
            {games.map((game, i) => (
                <div
                    key={i}
                    className="flex flex-row gap-6 h-32 justify-between items-center hover:bg-m-white-hover p-10"
                    onClick={() => router.push("/game/" + game.id)}
                >
                    <div className="flex-1 flex flex-col gap-4">
                        <h1 className="text-m-primary-dark text-2xl font-medium">{game.name}</h1>
                        <p className="text-m-black">{game.description}</p>
                    </div>
                    <div>
                        <p>Last updated: {game.updatedAt.toDateString()}</p>
                    </div>
                    <div className="flex-row">
                        <div className="px-12 py-2"><Link href={"/edit/" + game.id}><Button className="bg-m-accent-dark hover:bg-m-accent w-48">Edit <Code2 /></Button></Link></div>
                        <div className="px-12 py-2"><Link href={"/deploy/" + game.id}><Button className="bg-m-primary hover:bg-m-primary-light w-48">Deploy <Rocket /></Button></Link></div>
                    </div>
                </div>
            ))}
        </div>
    </>;
}