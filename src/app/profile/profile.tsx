"use client";

import type { Creator } from "~/server/db/schema";
import { Button } from "../components/ui/button";
import { Gamepad, Rocket } from "lucide-react";
import Error500 from "../pages/500";
import SpaceBox from "./space";
import DeploymentBox from "./deployment";
import { DateToString } from "~/lib/utils";
import { useState, useEffect } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import SpacePopup from "../components/spacepopup";
import Link from "next/link";

export default function ProfilePage({ user }: { user: Creator }) {
    const [view, setView] = useState("");

    useEffect(() => setView(window.location.hash.slice(1) || "overview"), [])

    if(!user.spaces) return Error500({
        message: "Could not load your spaces",
        redirect: "/"
    });

    const spaces = user.spaces;
    const deployments = spaces.map(space => space.deployment).filter(x => !!x);
    const runningDeployments = deployments.reduce((a, c) => a + (c.status == "running" ? 1 : 0), 0);
    
    return <>
        <div className="bg-[url(/gradient_dream_shallow.png)] h-[50vh] p-32 flex flex-row justify-between">
            <div className="flex-1 flex flex-col gap-4 justify-center">
                <h1 className="text-m-black text-4xl font-light">Hello, <span className="text-m-accent font-extrabold">{user.displayName}</span></h1>
                <p className="text-m-accent-ultralight">Joined {DateToString(user.joinDate)}</p>
                <Link href="/profile/edit"><Button className="bg-black/50 duration-200">Edit Profile</Button></Link>
            </div>
            <div className="w-[500px] text-m-black font-medium flex flex-col gap-2 justify-center">
                <div className="w-full flex flex-row">
                    <p className="mr-auto">{runningDeployments} deployment{runningDeployments == 1 ? "" : "s"} running</p>
                    <Button variant="link" className="text-m-primary-ultradark" onClick={() => setView("deployments")}>View Deployments<Rocket /></Button>
                </div>
                <div className="w-full flex flex-row items-center">
                    <p className="mr-auto">{spaces.length} space{spaces.length == 1 ? "" : "s"} total</p>
                    <Button variant="link" className="text-m-primary-ultradark" onClick={() => setView("spaces")}>View Spaces<Gamepad /></Button>
                </div>
            </div>
        </div>
        <div>
            <Tabs value={view} className="px-48 bg-m-white-hover h-16 flex items-center" onValueChange={value => setView(value)}>
                <TabsList className="grid w-full grid-cols-3 justify-center bg-m-white items-center">
                    <TabsTrigger value="overview" className="">Overview</TabsTrigger>
                    <TabsTrigger value="spaces" className="">Spaces</TabsTrigger>
                    <TabsTrigger value="deployments" className="">Deployments</TabsTrigger>
                </TabsList>
            </Tabs>

            { view == "overview" && <div className="h-full p-32 bg-m-white flex flex-col">
                <h1 className="text-m-black text-4xl font-bold">Overview</h1>
                <div className="py-8 flex flex-col gap-4">
                    <p>{user.description}</p>
                    <p className="font-header"><span className="text-m-primary-dark font-semibold text-lg">{user.displayName}</span> has been a user since {DateToString(user.joinDate)} and has built {spaces.length} space{spaces.length == 1 ? "" : "s"}</p>
                </div>
                <div>
                    <h3 className="text-lg font-semibold py-8">Most Popular Spaces</h3>
                    <div className="grid grid-cols-3 gap-24">
                        {user.spaces.slice(0, 3).map((space, i) => (<SpacePopup space={space} owner={true} key={i} />))}
                    </div>
                </div>
            </div> }

            { view == "spaces" && <div className="h-full p-32 bg-m-white flex flex-col">
                <h1 className="text-m-black text-4xl font-bold pb-8">Your Spaces</h1>
                <div className="grid grid-cols-3 gap-24">
                    {spaces.map((space, i) => (<SpacePopup space={space} owner={true} key={i} />))}
                </div>
            </div> }

            { view == "deployments" && <div className="h-full p-32 bg-m-white flex flex-col">
                <h1 className="text-m-black text-4xl font-bold pb-8">Your Deployments</h1>
                {spaces.filter(x => !!x.deployment).map((space, i) => (<DeploymentBox space={space} key={i} />))}
            </div> }
        </div>
    </>;
}