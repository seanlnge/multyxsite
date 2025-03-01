"use client";

import Link from "next/link";
import type { Creator } from "~/server/db/schema";
import { Button } from "../components/ui/button";
import { Gamepad, Rocket } from "lucide-react";
import Error500 from "../pages/500";
import SpaceBox from "./space";
import { DateToString } from "~/lib/utils";

export default function ProfilePage({ user }: { user: Creator }) {
    if(!user.spaces) return Error500({
        message: "Could not load your spaces",
        redirect: "/"
    });

    const spaces = user.spaces;
    const deployments = spaces.map(space => space.deployment).filter(x => !!x);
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
                    <p className="mr-auto">{spaces.length} space{spaces.length == 1 ? "" : "s"} total</p>
                    <Link href="/profile/spaces"><Button variant="link" className="text-m-primary-ultralight">View spaces<Gamepad /></Button></Link>
                </div>
            </div>
        </div>
        <div className="h-full p-32 bg-m-white flex flex-col">
            <h1 className="text-m-black text-4xl font-bold pb-8">Your spaces</h1>
            {user.spaces.slice(0, 3).map((space, i) => (<SpaceBox space={space} key={i} />))}
        </div>
    </>;
}