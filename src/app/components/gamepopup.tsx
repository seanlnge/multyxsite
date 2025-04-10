"use client";

import type { Game } from "~/server/db/schema";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import Link from "next/link";
import { Braces, CircleAlert, CircleCheck, CircleX, FileText, Settings } from "lucide-react";
import { DateToString } from "~/lib/utils";
import { api } from "~/trpc/react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./ui/hover-card";
import { Css3Plain, Html5Plain, JavascriptOriginal, TypescriptPlain } from "devicons-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
const FileIcon = (props: { extension: string, className?: string }) => {
    if(props.extension == 'js') return <JavascriptOriginal className={props.className} />
    if(props.extension == 'css') return <Css3Plain className={props.className} />
    if(props.extension == 'html') return <Html5Plain className={props.className} />
    if(props.extension == 'ts') return <TypescriptPlain className={props.className} />
    if(props.extension == 'json') return <Braces className={props.className} />
    return <FileText className={props.className} />
};

export default function GamePopup({ game, owner }: { game: Game, owner: boolean }) {
    const { data: deployment } = api.deploy.get.useQuery({ gameId: game.id });
    const router = useRouter();

    const popupId = "popup-" + game.id;

    useEffect(() => {
        if(deployment?.imageUrl) {
            fetch(deployment.imageUrl).then(res => res.blob()).then(blob => {
                const url = URL.createObjectURL(blob);
                const image = document.getElementById(popupId) as HTMLImageElement;
                image.style.backgroundImage = `url("${url}")`;
            });
        }
    }, [deployment]);

    return <Dialog>
        <DialogTrigger asChild>
            <div id={popupId} className="bg-[url(/gradient_purple.png)] bg-cover bg-center aspect-square p-8 shadow-xl hover:shadow-2xl hover:cursor-pointer flex flex-col">
                <div className="flex">
                    <h1 className="text-lg mr-auto">{game.name}</h1>
                    <HoverCard>
                        <HoverCardTrigger asChild>
                            <div>
                                { game.status == "running" && <p className="ml-auto text-m-accent"><CircleCheck /></p> }
                                { game.status == "building" && <p className="ml-auto text-blue-500"><CircleAlert /></p> }
                                { game.status == "failed" && <p className="ml-auto text-red-500"><CircleAlert /></p> }
                                { game.status == "stopped" && <p className="ml-auto text-red-500"><CircleX /></p> }
                                { game.status == "undeployed" && <p className="ml-auto text-m-grey"><CircleX /></p> }
                            </div>
                        </HoverCardTrigger>
                        <HoverCardContent className="w-auto">
                            { game.status == "running" && <p className="text-nowrap text-sm">This game is up and running</p> }
                            { game.status == "building" && <p className="text-nowrap text-sm">This game is currently being built</p> }
                            { game.status == "failed" && <p className="text-nowrap text-sm">This game crashed or failed to deploy</p> }
                            { game.status == "stopped" && <p className="text-nowrap text-sm">This game was stopped due to inactivity or insufficient deploy tokens</p> }
                            { game.status == "undeployed" && <p className="text-nowrap text-sm">This game is not currently running</p> }
                        </HoverCardContent>
                    </HoverCard>
                </div>
                { game.status == "running" && deployment && <p className="py-2">{deployment.players}{deployment.maxPlayers != 0 ? " / " + deployment.maxPlayers : ""} players</p> }
                <div className="mt-auto flex items-center">
                    <p className="font-header text-m-accent font-medium">{DateToString(game.createdAt)}</p>
                    <Button className="ml-auto w-24">View</Button>
                </div>
            </div>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px] bg-m-white">
            <DialogHeader>
                <DialogTitle className="text-2xl font-bold flex flex-row gap-2 items-center">
                    <div className="flex flex-row items-center">
                        {game.name}
                        { owner && <Button variant="link" className="text-m-black" onClick={() => router.push("/game/" + game.id + "/settings")}>
                            <Settings className="size-2" />
                        </Button>}
                    </div>
                </DialogTitle>
                <DialogDescription className="text-m-black text-base">{game.description}</DialogDescription>
            </DialogHeader>
            { owner && game.status == "running" && deployment && <div>
                <h2 className="text-xl">Deployment Settings</h2>
                <div className="flex flex-col gap-1">
                    <p>{deployment.vcpu} vCPU{deployment.vcpu == "1" ? "" : "s" }</p>
                    <p>{deployment.gbram} GB{deployment.gbram == "1" ? "" : "s" } Memory</p>
                    <p>{deployment.terminationMinutes == 0
                        ? "Always On"
                        : "Terminates After " + deployment.terminationMinutes + " Minutes Of Inactivity"
                    }</p>
                    <p>{
                    deployment.forceSignIn
                        ? "Players Must Be Signed In"
                        : "Any Players Can Join"
                    }</p>
                </div>
            </div>}
            <DialogFooter>
                { game.status == "running" && deployment && <div className="mr-auto flex flex-col justify-center text-sm">
                    <p>{deployment.players}{deployment.maxPlayers != 0 ? " / " + deployment.maxPlayers : ""} players</p>
                </div> }
                { owner && <Link href={"/edit/" + game.id}><Button className="bg-m-primary">Edit</Button></Link>}
                { owner && <Link href={"/deploy/" + game.id}><Button className="bg-m-primary-dark">{deployment ? "Redeploy" : "Deploy"}</Button></Link>}
            </DialogFooter>
      </DialogContent>
    </Dialog>;
}