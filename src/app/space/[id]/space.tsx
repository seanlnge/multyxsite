"use client";

import type { Space } from "~/server/db/schema";
import Link from "next/link";
import { Button } from "~/app/components/ui/button";
import { api } from "~/trpc/react";
import Error500 from "~/app/pages/500";
import { useState } from "react";
import { Settings } from "lucide-react";
import { TimeToString } from "~/lib/utils";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

import { Separator } from "~/app/components/ui/separator";

export default function({ space, options }: { space: Space, options: boolean }) {
    if(!space.deployment) return Error500({
        message: "Could not load space deployment",
        redirect: "/profile"
    });

    const [spaceStatus, setSpaceStatus] = useState(space.deployment.status);
    const { mutate: terminate } = api.deploy.terminate.useMutation({
        onSuccess: () => {
            setSpaceStatus("stopped");
        }
    });
    
    const { data: deployment } = api.deploy.get.useQuery({
        spaceId: space.id
    }, {
        enabled: !!space.deployment,
        refetchInterval: 3000
    });
    
    return <>
        <div className="bg-[url(/hero_bg.png)] h-[60vh] flex flex-col w-full">
            { options && <div className="p-4 ml-auto">
                <Dialog>
                    <DialogTrigger asChild>
                        <Settings className="text-m-white hover:cursor-pointer hover:text-m-accent-light" />
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                        <DialogTitle>Edit <span className="text-m-primary">{space.name}</span></DialogTitle>
                        <DialogDescription>
                            Change space and deployment settings
                        </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="flex flex-row items-center gap-4">
                                <label className="font-medium">Change Viewing Settings</label>
                                <Button className="ml-auto">View Settings</Button>
                            </div>
                            <div className="flex flex-row items-center gap-4">
                                <label className="font-medium">Update deployment</label>
                                <Button className="ml-auto">View Deployment</Button>
                            </div>
                            <Separator />
                            <div className="flex flex-row items-center gap-4">
                                <label className="font-medium">Pause deployment</label>
                                <Button className="ml-auto">Pause</Button>
                            </div>
                            <div className="flex flex-row items-center gap-4">
                                <label className="font-medium">End deployment</label>
                                <Button
                                    className="ml-auto"
                                    variant="destructive"
                                    onClick={() => terminate({ spaceId: space.id })}
                                >Terminate</Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>}
            <div className="flex-1 flex flex-col gap-6 pl-24 justify-center">
                <h1 className="text-4xl font-bold text-m-white">
                    <Link href={"/profile/" + (encodeURIComponent(space.creator?.displayName ?? "0"))} className="text-m-primary-ultralight">{space.creator?.displayName ?? "anon"}</Link> / {space.name}
                </h1>
                <p className="text-m-white">{space.description}</p>
                <Link href={"/play/" + space.id}><Button className="bg-m-primary-light">Join space</Button></Link>
            </div>
            { deployment ?
                <div className="p-4 flex flex-row gap-4 ml-auto mt-auto text-m-white text-sm">
                    <p>Deployed at {TimeToString(deployment.deployTime!)}</p>
                    <p>1 vCPU</p>
                    <p>4 GB RAM</p>
                </div>
            :
                <div className="p-4 flex flex-row gap-4 ml-auto mt-auto text-m-white text-sm">
                    <p>Created at {TimeToString(space.createdAt)}</p>
                    <p>Last updated at {TimeToString(space.updatedAt)}</p>
                </div>
            }
        </div>
    </>;
}