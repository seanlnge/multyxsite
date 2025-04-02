"use client";

import type { Creator } from "~/server/db/schema";
import { Button } from "../components/ui/button";
import { Gamepad, Globe, InstagramIcon, PackageOpen, Plus, Rocket, Search } from "lucide-react";
import { DateToString } from "~/lib/utils";
import { useState, useEffect } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import GamePopup from "../components/gamepopup";
import { Switch } from "../components/ui/switch";
import Settings from "./settings";
import { Input } from "../components/ui/input";
import lunr from "lunr";
import Error500 from "../pages/500";
import Link from "next/link";
import { GithubOriginal, LinkedinOriginal } from "devicons-react";

export default function ProfilePage({ user }: { user: Creator }) {
    const [view, setView] = useState("");
    const [deployedFilter, setDeployedFilter] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => setView(window.location.hash.slice(1) || "overview"), [])

    if(!user.games) return Error500({
        message: "Could not load your games",
        redirect: "/"
    });

    const games = user.games;
    const gamesWithDeployments = games.filter(x => !!x.deployment);
    const deployments = gamesWithDeployments.map(game => game.deployment!);
    const runningDeployments = deployments.reduce((a, c) => a + (c.status == "running" ? 1 : 0), 0);
    
    /* Search filters */
    const gamesIndex = lunr(function() {
        this.ref('index');
        this.field('name');
        this.field('description');
        games.forEach((game, i) => this.add({
            index: i.toString(),
            name: game.name?.toLowerCase(),
            description: game.description?.toLowerCase()
        }));
    });
    const deploymentsIndex = lunr(function() {
        this.ref("index");
        this.field("name", { boost: 10 });
        this.field("description");
        gamesWithDeployments.forEach((game, i) => this.add({
            index: i.toString(),
            name: game.name?.toLowerCase(),
            description: game.description?.toLowerCase()
        }));
    });
    function getGames() {
        const matchQuery = (deployedFilter ? deploymentsIndex : gamesIndex).search(searchQuery.toLowerCase());
        const matches = matchQuery.map(x => (deployedFilter ? gamesWithDeployments : games)[parseInt(x.ref)]!);
        return matchQuery.length ? matches : games.filter(x => deployedFilter ? !!x.deployment : true);
    }
    
    const parseLink = (link: string) => link.slice(0, 8) == 'https://' ? link.slice(8) : link;

    return <main>
        <div className="bg-[url(/gradient_purple.png)] bg-fixed h-[60vh] p-8 flex flex-row justify-between">
            <div className="flex-1 flex flex-col gap-4 justify-center pl-24">
                <h1 className="text-m-black text-4xl font-light">Hello, <span className="text-m-primary font-extrabold">{user.displayName}</span></h1>
                <p className="text-m-accent-ultralight">Joined {DateToString(user.joinDate)}</p>
                <Button className="bg-black/50 duration-200 w-min" onClick={() => setView("settings")}>Edit Profile</Button>
            </div>
            <div className="w-[500px] text-m-white font-header font-medium flex flex-col justify-evenly shadow-2xl shadow-black/40 bg-black/30 px-8 py-8 mr-24 rounded-md">
                <div className="w-full flex flex-row items-center">
                    <p className="mr-auto">You have <span className="text-m-accent font-bold">{user.deployTokens}</span> tokens</p>
                    <Link href="/pricing"><Button variant="link" className="text-m-accent-ultralight font-bold">Get more<Plus /></Button></Link>
                </div>
                <div className="w-full flex flex-row items-center">
                    <p className="mr-auto">{runningDeployments} deployment{runningDeployments == 1 ? "" : "s"} running</p>
                    <Button variant="link" className="text-m-accent-ultralight font-bold" onClick={() => { setView("games"); setDeployedFilter(true) }}>View Deployments<Rocket /></Button>
                </div>
                <div className="w-full flex flex-row items-center">
                    <p className="mr-auto">{games.length} game{games.length == 1 ? "" : "s"} total</p>
                    <Button variant="link" className="text-m-accent-ultralight font-bold" onClick={() => { setView("games"); setDeployedFilter(false) }}>View Games<Gamepad /></Button>
                </div>
            </div>
        </div>
        <div>
            <Tabs value={view} className="px-48 bg-[url(/gradient_purple.png)] bg-fixed flex items-center" onValueChange={value => setView(value)}>
                <TabsList className="grid w-full grid-cols-3 justify-center bg-m-white items-center shadow-xl translate-y-1/2">
                    <TabsTrigger value="overview" className="">Overview</TabsTrigger>
                    <TabsTrigger value="games" className="">Games</TabsTrigger>
                    <TabsTrigger value="settings" className="">Profile Settings</TabsTrigger>
                </TabsList>
            </Tabs>

            { view == "overview" && <div className="h-full p-32 bg-m-white flex flex-col">
                <h1 className="text-m-black text-4xl font-bold">Overview</h1>
                <div className="py-8 flex flex-col gap-4">
                    <p>{user.description}</p>
                    { user.website && <a target="_blank" href={user.website} rel="noopener noreferrer" className="inline-flex gap-4 items-center underline underline-offset-4">
                        <Globe className="!size-6" />{parseLink(user.website)}
                    </a>}
                    { user.github && <a target="_blank" href={user.github} rel="noopener noreferrer" className="inline-flex gap-4 items-center underline underline-offset-4">
                        <GithubOriginal className="!size-6" />{parseLink(user.github)}
                    </a>}
                    { user.linkedin && <a target="_blank" href={user.linkedin} rel="noopener noreferrer" className="inline-flex gap-4 items-center underline underline-offset-4">
                        <LinkedinOriginal className="!size-6" />{parseLink(user.linkedin)}
                    </a>}
                    { user.instagram && <a target="_blank" href={user.instagram} rel="noopener noreferrer" className="inline-flex gap-4 items-center underline underline-offset-4">
                        <InstagramIcon className="!size-6" />{parseLink(user.instagram)}
                    </a>}
                    <p className="font-header"><span className="text-m-primary-dark font-semibold text-lg">{user.displayName}</span> has been a user since {DateToString(user.joinDate)} and has built {games.length} game{games.length == 1 ? "" : "s"}</p>
                </div>
                <div>
                    <h3 className="text-lg font-semibold py-8">Most Popular Games</h3>
                    { user.games.length ?
                        <div className="grid grid-cols-3 gap-24">
                            {user.games.slice(0, 3).map((game, i) => (<GamePopup game={game} owner={true} key={i} />))}
                        </div>
                    :
                        <div className="flex flex-col items-center justify-center py-8 gap-8">
                            <PackageOpen className="size-16 text-m-grey" />
                            <h4 className="text-m-grey">{user.displayName} does not have any games</h4>
                        </div>
                    }
                </div>
            </div> }

            { view == "games" && <div className="h-full p-32 bg-m-white flex flex-col">
                <div className="pb-8 flex flex-row items-center">
                    <div className="mr-auto flex flex-row items-center gap-4">
                        <h1 className="text-m-black text-4xl font-bold text-nowrap mr-8">Your Games</h1>
                    </div>
                    <div className="ml-auto flex flex-row items-center gap-4">
                        <Input placeholder="Search..." onChange={e => setSearchQuery(e.target.value)} />
                        <h5 className="text-nowrap">Only Deployments</h5>
                        <Switch className="mr-4" checked={deployedFilter} onCheckedChange={setDeployedFilter}/>
                    </div>
                </div>
                {
                    getGames().length ? <div className="grid grid-cols-3 gap-24">
                        { getGames().map((game, i) => (<GamePopup game={game} owner={true} key={i} />)) }
                    </div>

                    : <div className="flex flex-col items-center justify-center py-8 gap-8">
                        <PackageOpen className="size-16 text-m-grey" />
                        <h4 className="text-m-grey">{user.displayName} does not have any {deployedFilter ? "deployments" : "games"} {searchQuery ? "that match this search" : ""}</h4>
                    </div>
                }
            </div>}

            { view == "settings" && <Settings profile={user} /> }
        </div>
    </main>;
}