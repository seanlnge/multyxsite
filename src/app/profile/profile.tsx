"use client";

import type { Creator } from "~/server/db/schema";
import { Button } from "../components/ui/button";
import { Gamepad, Globe, InstagramIcon, PackageOpen, Plus, Rocket } from "lucide-react";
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
import Image from "next/image";
import { GithubOriginal, LinkedinOriginal } from "devicons-react";
import { api } from "~/trpc/react";
import { useToast } from "../components/hooks/use-toast";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "../components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";

export default function ProfilePage({ user }: { user: Creator }) {
    const [view, setView] = useState("");
    const [runningFilter, setRunningFilter] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const { toast } = useToast();
    
    const getImagePutUrl = api.profile.getImagePutUrl.useQuery();

    useEffect(() => setView(window.location.hash.slice(1) || "overview"), [])

    if(!user.games) return Error500({
        message: "Could not load your games",
        redirect: "/"
    });

    const games = user.games;
    const runningGames = games.filter(game => game.status == "running");
    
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
    const runningGamesIndex = lunr(function() {
        this.ref("index");
        this.field("name", { boost: 10 });
        this.field("description");
        runningGames.forEach((game, i) => this.add({
            index: i.toString(),
            name: game.name?.toLowerCase(),
            description: game.description?.toLowerCase()
        }));
    });
    function getGames() {
        const matchQuery = (runningFilter ? runningGamesIndex : gamesIndex).search(searchQuery.toLowerCase());
        const matches = matchQuery.map(x => (runningFilter ? runningGames : games)[parseInt(x.ref)]!);
        return matchQuery.length ? matches : games.filter(x => runningFilter ? !!x.deployment : true);
    }

    const parseLink = (link: string) => link.startsWith('https://') ? link.slice(8) : link;

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setSelectedFile(file);
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
        }
    };

    const handleUpload = async () => {
        if (!selectedFile || !getImagePutUrl.data) return;

        try {
            // Get file extension
            const fileExtension = selectedFile.name.split('.').pop()?.toLowerCase();
            if (!fileExtension || !['png', 'jpg', 'jpeg'].includes(fileExtension)) {
                toast({
                    title: "Invalid file type",
                    description: "Please select a PNG, JPG, or JPEG file",
                    variant: "destructive",
                });
                return;
            }
            
            // Upload the file
            const res = await fetch(getImagePutUrl.data, {
                method: 'PUT',
                body: selectedFile,
                headers: {
                    'Content-Type': `image/${fileExtension}`,
                },
            });
            if(!res.ok) throw new Error("Failed to upload image");
            
            // Update the avatar image
            const avatarImg = document.getElementById("avatar") as HTMLImageElement;
            if (avatarImg && previewUrl) {
                avatarImg.src = previewUrl;
            }
            
            toast({
                title: "Success!",
                description: "Your profile image has been successfully updated",
                duration: 3000,
                className: "bg-green-300",
            });
        } catch (error) {
            console.error("Error uploading image:", error);
            toast({
                title: "Uh oh!",
                description: "There was an error uploading your image. Please try again.",
                variant: "destructive",
                duration: 3000,
            });
        }
    };

    return <main>
        <div className="bg-[url(/gradient_purple.png)] bg-cover bg-center bg-fixed h-[60vh] p-8 pt-20 flex flex-row justify-between">
            <div className="flex-1 flex flex-col gap-4 justify-center pl-24">
                <div className="flex flex-row items-center gap-4">
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Avatar className="size-16 border-2 border-m-primary hover:border-m-primary-dark hover:scale-105 transition-all duration-200 cursor-pointer">
                                <AvatarImage src={`https://d1qgib74a8xma4.cloudfront.net/${user.id}`} />
                                <AvatarFallback>{user.displayName?.[0] ?? "A"}</AvatarFallback>
                            </Avatar>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Change Profile Image</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Select a new image to upload as your profile picture.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <div className="py-4">
                                <div className="flex flex-col items-center gap-4">
                                    {previewUrl && (
                                        <Image 
                                            src={previewUrl} 
                                            alt="Preview"
                                            width={200}
                                            height={200} 
                                            className="w-32 h-32 rounded-full object-cover" 
                                        />
                                    )}
                                    <Input 
                                        type="file" 
                                        accept="image/png,image/jpeg,image/jpg" 
                                        onChange={handleFileChange}
                                        className="w-full"
                                    />
                                </div>
                            </div>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleUpload}>Upload</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                    <h1 className="text-m-black text-4xl font-light">Hello, <span className="text-m-primary font-extrabold">{user.displayName}</span></h1>
                </div>
                <p className="text-m-accent-ultralight">Joined {DateToString(user.joinDate)}</p>
                <Button className="bg-black/50 duration-200 w-min" onClick={() => setView("settings")}>Edit Profile</Button>
            </div>
            <div className="w-[500px] text-m-white font-header font-medium flex flex-col justify-evenly shadow-2xl shadow-black/40 bg-black/30 px-8 py-8 mr-24 rounded-md">
                <div className="w-full flex flex-row items-center">
                    <p className="mr-auto">You have <span className="text-m-accent font-bold">{user.deployTokens}</span> tokens</p>
                    <Link href="/pricing"><Button variant="link" className="text-m-accent-ultralight font-bold">Get more<Plus /></Button></Link>
                </div>
                <div className="w-full flex flex-row items-center">
                    <p className="mr-auto">{runningGames.length} deployment{runningGames.length == 1 ? "" : "s"} running</p>
                    <Button variant="link" className="text-m-accent-ultralight font-bold" onClick={() => { setView("games"); setRunningFilter(true) }}>View Deployments<Rocket /></Button>
                </div>
                <div className="w-full flex flex-row items-center">
                    <p className="mr-auto">{games.length} game{games.length == 1 ? "" : "s"} total</p>
                    <Button variant="link" className="text-m-accent-ultralight font-bold" onClick={() => { setView("games"); setRunningFilter(false) }}>View Games<Gamepad /></Button>
                </div>
            </div>
        </div>
        <div>
            <Tabs value={view} className="px-48 bg-[url(/gradient_purple.png)] bg-cover bg-center bg-fixed flex items-center" onValueChange={value => setView(value)}>
                <TabsList className="grid w-full grid-cols-3 justify-center bg-m-white dark:bg-m-black items-center shadow-xl translate-y-1/2">
                    <TabsTrigger value="overview" className="">Overview</TabsTrigger>
                    <TabsTrigger value="games" className="">Games</TabsTrigger>
                    <TabsTrigger value="settings" className="">Profile Settings</TabsTrigger>
                </TabsList>
            </Tabs>

            { view == "overview" && <div className="h-full p-32 bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white flex flex-col">
                <h1 className="text-4xl font-bold">Overview</h1>
                <div className="py-8 flex flex-col gap-4">
                    <p>{user.description}</p>
                    { user.website && <a target="_blank" href={user.website} rel="noopener noreferrer" className="inline-flex gap-4 items-center underline underline-offset-4">
                        <Globe className="size-6!" />{parseLink(user.website)}
                    </a>}
                    { user.github && <a target="_blank" href={user.github} rel="noopener noreferrer" className="inline-flex gap-4 items-center underline underline-offset-4">
                        <GithubOriginal className="size-6!" />{parseLink(user.github)}
                    </a>}
                    { user.linkedin && <a target="_blank" href={user.linkedin} rel="noopener noreferrer" className="inline-flex gap-4 items-center underline underline-offset-4">
                        <LinkedinOriginal className="size-6!" />{parseLink(user.linkedin)}
                    </a>}
                    { user.instagram && <a target="_blank" href={user.instagram} rel="noopener noreferrer" className="inline-flex gap-4 items-center underline underline-offset-4">
                        <InstagramIcon className="size-6!" />{parseLink(user.instagram)}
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

            { view == "games" && <div className="h-full p-32 bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white flex flex-col">
                <div className="pb-8 flex flex-row items-center">
                    <div className="mr-auto flex flex-row items-center gap-4">
                        <h1 className="text-4xl font-bold text-nowrap mr-8">Your Games</h1>
                    </div>
                    <div className="ml-auto flex flex-row items-center gap-4">
                        <Input placeholder="Search..." onChange={e => setSearchQuery(e.target.value)} />
                        <h5 className="text-nowrap">Only Deployments</h5>
                        <Switch className="mr-4 data-[state=checked]:bg-m-primary-dark" checked={runningFilter} onCheckedChange={setRunningFilter}/>
                    </div>
                </div>
                {
                    getGames().length ? <div className="grid grid-cols-3 gap-24">
                        { getGames().map((game, i) => (<GamePopup game={game} owner={true} key={i} />)) }
                    </div>

                    : <div className="flex flex-col items-center justify-center py-8 gap-8">
                        <PackageOpen className="size-16 text-m-grey" />
                        <h4 className="text-m-grey">{user.displayName} does not have any {runningFilter ? "deployments" : "games"} {searchQuery ? "that match this search" : ""}</h4>
                    </div>
                }
            </div>}

            { view == "settings" && <Settings profile={user} /> }
        </div>
    </main>;
}