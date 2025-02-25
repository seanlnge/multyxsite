"use client";

import { useRouter } from "next/navigation";
import Error500 from "~/app/pages/500";
import type { Creator } from "~/server/db/schema";

export default function ProfilePage({ profile }: { profile: Creator }) {
    if(!profile.games) return Error500({
        message: "Could not load this profile's games",
        redirect: "/profile"
    });

    const router = useRouter();

    return <>
        <div className="bg-[url(/hero_bg.png)] h-[50vh] p-32">
            <div className="flex-1 flex flex-row gap-4 items-center">
                <h1 className="text-m-white text-4xl font-light">{profile.displayName}</h1>
            </div>
        </div>
        <div className="h-full p-32 bg-m-white flex flex-col">
            <h1 className="text-m-black text-4xl font-bold pb-8">Games</h1>
            {profile.games.map((game, i) => (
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
                </div>
            ))}
        </div>
    </>;
}