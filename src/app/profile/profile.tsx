"use client";

import type { Creator } from "~/server/db/schema";
import { Button } from "../components/ui/button";
import { Gamepad, Rocket, Search } from "lucide-react";
import Error500 from "../pages/500";
import { DateToString } from "~/lib/utils";
import { useState, useEffect } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import SpacePopup from "../components/spacepopup";
import Link from "next/link";
import { Switch } from "../components/ui/switch";
import Settings from "./settings";
import { Input } from "../components/ui/input";
import lunr from "lunr";

export default function ProfilePage({ user }: { user: Creator }) {
    const [view, setView] = useState("");
    const [deployedFilter, setDeployedFilter] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => setView(window.location.hash.slice(1) || "overview"), [])

    if(!user.spaces) return Error500({
        message: "Could not load your spaces",
        redirect: "/"
    });

    const spaces = user.spaces;
    const deployments = spaces.map(space => space.deployment).filter(x => !!x);
    const runningDeployments = deployments.reduce((a, c) => a + (c.status == "running" ? 1 : 0), 0);
    
    /* Search filters */
    const spacesIndex = lunr(function() {
        this.ref('index');
        this.field('name');
        this.field('description');
        spaces.forEach((space, i) => this.add({
            index: i.toString(),
            name: space.name?.toLowerCase(),
            description: space.description?.toLowerCase()
        }));
    });
    const deploymentsIndex = lunr(function() {
        this.ref("index");
        this.field("name", { boost: 10 });
        this.field("description");
        spaces.filter(x => !!x.deployment).forEach((space, i) => this.add({
            index: i.toString(),
            name: space.name?.toLowerCase(),
            description: space.description?.toLowerCase()
        }));
    })
    function getSpaces() {
        const matchQuery = (deployedFilter ? deploymentsIndex : spacesIndex).search(searchQuery.toLowerCase()).map(x => spaces[parseInt(x.ref)]!);
        console.log(matchQuery)
        return matchQuery.length ? matchQuery : spaces.filter(x => deployedFilter ? !!x.deployment : true);
    }
    
    return <>
        <div className="bg-[url(/gradient_dream_shallow.png)] h-[50vh] p-32 flex flex-row justify-between">
            <div className="flex-1 flex flex-col gap-4 justify-center">
                <h1 className="text-m-black text-4xl font-light">Hello, <span className="text-m-accent font-extrabold">{user.displayName}</span></h1>
                <p className="text-m-accent-ultralight">Joined {DateToString(user.joinDate)}</p>
                <Button className="bg-black/50 duration-200 w-min" onClick={() => setView("settings")}>Edit Profile</Button>
            </div>
            <div className="w-[500px] text-m-black font-medium flex flex-col gap-2 justify-center">
                <div className="w-full flex flex-row">
                    <p className="mr-auto">{runningDeployments} deployment{runningDeployments == 1 ? "" : "s"} running</p>
                    <Button variant="link" className="text-m-primary-ultradark" onClick={() => { setView("spaces"); setDeployedFilter(true) }}>View Deployments<Rocket /></Button>
                </div>
                <div className="w-full flex flex-row items-center">
                    <p className="mr-auto">{spaces.length} space{spaces.length == 1 ? "" : "s"} total</p>
                    <Button variant="link" className="text-m-primary-ultradark" onClick={() => { setView("spaces"); setDeployedFilter(false) }}>View Spaces<Gamepad /></Button>
                </div>
            </div>
        </div>
        <div>
            <Tabs value={view} className="px-48 bg-m-white-hover h-16 flex items-center" onValueChange={value => setView(value)}>
                <TabsList className="grid w-full grid-cols-3 justify-center bg-m-white items-center">
                    <TabsTrigger value="overview" className="">Overview</TabsTrigger>
                    <TabsTrigger value="spaces" className="">Spaces</TabsTrigger>
                    <TabsTrigger value="settings" className="">Profile Settings</TabsTrigger>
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
                <div className="pb-8 flex flex-row items-center">
                    <div className="mr-auto flex flex-row items-center gap-4">
                        <h1 className="text-m-black text-4xl font-bold text-nowrap mr-8">Your Spaces</h1>
                    </div>
                    <div className="ml-auto flex flex-row items-center gap-4">
                        <Input placeholder="Search..." onChange={e => setSearchQuery(e.target.value)} />
                        <h5 className="text-nowrap">Only Deployments</h5>
                        <Switch className="mr-4" checked={deployedFilter} onCheckedChange={setDeployedFilter}/>
                    </div>
                </div>
                <div className="grid grid-cols-3 gap-24">
                    {getSpaces().map((space, i) => (<SpacePopup space={space} owner={true} key={i} />))}
                </div>
            </div> }

            { view == "settings" && <Settings profile={user} /> }
        </div>
    </>;
}