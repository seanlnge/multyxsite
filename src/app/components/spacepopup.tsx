"use client";

import type { Creator, Space } from "~/server/db/schema";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import Link from "next/link";
import { Circle, CircleAlert, CircleCheck } from "lucide-react";
import { DateToString } from "~/lib/utils";
import { api } from "~/trpc/react";

export default function SpacePopup({ space, owner }: { space: Space, owner: boolean }) {
    if(!space.deployment && !owner) return null;

    const { data: deployment } = api.deploy.get.useQuery({ spaceId: space.id });
    
    return <Dialog>
        <DialogTrigger asChild>
            <div className="bg-[url(/tessellation_shallow.png)] bg-fixed aspect-square p-8 shadow-xl hover:shadow-2xl hover:cursor-pointer flex flex-col">
                <div className="flex">
                    <h1 className="text-lg mr-auto">{space.name}</h1>
                    { deployment?.status && <p className={"ml-auto " + (deployment.status == "running" ? "text-m-accent" : "text-red-500")}>
                        {deployment.status == "running" ? <CircleCheck /> :  <CircleAlert />}
                    </p> }
                </div>
                { deployment?.status && <p className="py-2">{deployment.players}{deployment.maxPlayers != 0 ? " / " + deployment.maxPlayers : ""} players</p> }
                <div className="mt-auto flex items-center">
                    <p className="font-header text-m-accent font-medium">{DateToString(space.createdAt)}</p>
                    <Button className="ml-auto w-24">View</Button>
                </div>
            </div>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px] bg-m-white">
            <DialogHeader>
                <DialogTitle className="text-2xl font-bold">{space.name}</DialogTitle>
                <DialogDescription className="text-m-black text-base">{space.description}</DialogDescription>
            </DialogHeader>
            { owner && deployment?.status && <div>
                <h2 className="text-xl">Deployment Settings</h2>
                <div className="flex flex-col gap-1">
                    <p>{deployment.vcpu} vCPU{deployment.vcpu == "1" ? "" : "s" }</p>
                    <p>{deployment.gbram} GB{deployment.gbram == "1" ? "" : "s" } Memory</p>
                    <p>{deployment.terminationMinutes == 0
                        ? "Always On"
                        : "Terminates After " + deployment.terminationMinutes + " Minutes Of Inactivity"
                    }</p>
                    <p>{
                    deployment.forceSignIn == true
                        ? "Any Players Can Join"
                        : "Players Must Be Signed In"
                    }</p>
                </div>
            </div>}
            <DialogFooter>
                { deployment?.status &&  <div className="mr-auto flex flex-col justify-center text-sm">
                    <p>{deployment.players}{deployment.maxPlayers != 0 ? " / " + deployment.maxPlayers : ""} players</p>
                </div> }
                <Link href={"/space/" + space.id}><Button className="bg-m-primary-light">View</Button></Link>
                { owner && <Link href={"/edit/" + space.id}><Button className="bg-m-primary">Edit</Button></Link>}
            </DialogFooter>
      </DialogContent>
    </Dialog>;
}