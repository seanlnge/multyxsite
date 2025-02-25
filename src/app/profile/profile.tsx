"use client";

import Link from "next/link";
import type { Creator } from "~/server/db/schema";
import { Button } from "../components/ui/button";
import { Circle, CircleCheck, CircleX, Code2, Gamepad, Rocket } from "lucide-react";
import { useRouter } from "next/navigation";
import Error500 from "../pages/500";
import { Spinner } from "../components/ui/spinner";
import { api } from "~/trpc/react";
import { useState } from "react";
import GameBox from "./game";
import { DateToString } from "~/lib/utils";

export default function ProfilePage({ user }: { user: Creator }) {
    if(!user.games) return Error500({
        message: "Could not load your games",
        redirect: "/"
    });
    const router = useRouter();

    const games = user.games;
    const deployments = games.map(game => game.deployment).filter(x => !!x);
    const runningDeployments = deployments.reduce((a, c) => a + (c.status == "running" ? 1 : 0), 0);
    
    return <>
        <div className="bg-[url(/hero_bg.png)] h-[50vh] p-32 flex flex-row justify-between">
            <div className="flex-1 flex flex-col gap-4 justify-center">
                <h1 className="text-m-white text-4xl font-light">Hello, <span className="text-m-accent font-extrabold">{user.displayName}</span></h1>
                <p className="text-m-primary-ultralight">Joined {DateToString(user.joinDate)}</p>
            </div>
            <div className="w-[500px] text-m-white font-medium flex flex-col gap-2 justify-center">
                <div className="w-full flex flex-row">
                    <p className="mr-auto">{runningDeployments} deployment{runningDeployments == 1 ? "" : "s"} running</p>
                    <Link href="/deployments"><Button variant="link" className="text-m-primary-ultralight">View Deployments<Rocket /></Button></Link>
                </div>
                <div className="w-full flex flex-row items-center">
                    <p className="mr-auto">{games.length} game{games.length == 1 ? "" : "s"} total</p>
                    <Link href="/profile/games"><Button variant="link" className="text-m-primary-ultralight">View Games<Gamepad /></Button></Link>
                </div>
            </div>
        </div>
        <div className="h-full p-32 bg-m-white flex flex-col">
            <h1 className="text-m-black text-4xl font-bold pb-8">Your Games</h1>
            {user.games.slice(0, 3).map((game, i) => (<GameBox game={game} key={i} />))}
        </div>
    </>;
}