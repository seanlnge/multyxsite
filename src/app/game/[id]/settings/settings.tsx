"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "~/app/components/ui/alert-dialog";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Separator } from "~/app/components/ui/separator";
import { Switch } from "~/app/components/ui/switch";
import { Game } from "~/server/db/schema";
import { api } from "~/trpc/react";


export function Settings({ game }: { game: Game }) {
    const { toast } = useToast();
    const router = useRouter();

    const [name, setName] = useState(game.name);
    const [description, setDescription] = useState(game.description);
    const [forceSignIn, setForceSignIn] = useState(game.deployment?.forceSignIn);
    const [maxPlayers, setMaxPlayers] = useState(game.deployment?.maxPlayers);
    const [terminationMinutes, setTerminationMinutes] = useState(game.deployment?.terminationMinutes);

    const updateGame = api.game.update.useMutation(); 
    const updateDeployment = api.deploy.save.useMutation();

    const callUpdateGame = async () => {
        await updateGame.mutateAsync({
            gameId: game.id,
            name,
            description,
        });

        if(!game.deployment) {
            return toast({
                title: "Success!",
                description: "Your game has been updated successfully",
                duration: 3000,
                className: "bg-green-300",
            });
        }

        await updateDeployment.mutateAsync({
            gameId: game.id,
            technology: game.deployment.technology as "javascript" | "typescript",
            runCommand: game.deployment.runCommand,
            vCPU: game.deployment.vCPU,
            gbRAM: game.deployment.gbRAM,
            terminationMinutes: terminationMinutes ?? 0,
            maxPlayers: maxPlayers ?? 0,
            forceSignIn: forceSignIn ?? false,
        });

        toast({
            title: "Success!",
            description: "Your game has been updated successfully",
            duration: 3000,
            className: "bg-green-300",
        });
    }

    const deleteGame = api.game.delete.useMutation({
        onSuccess: () => {
            toast({
                title: "Success!",
                description: "Your game has been deleted successfully",
                duration: 3000,
                className: "bg-green-300",
            });
            router.push("/profile");
        }
    }); 
    return <div className="flex flex-col gap-6 w-full">
        <div className="bg-[url(/gradient_purple.png)] h-[200px] w-full bg-fixed p-8  flex flex-col justify-center items-center">
            <h1 className="text-2xl text-center mr-auto font-bold w-full">Changing Settings For <span className="text-m-primary-shallowultralight">{game.name}</span></h1>
        </div>

        <div className="flex flex-col gap-6 p-14 pt-6 w-full">
            <div className="w-full py-2">
                <h1 className="font-semibold text-lg">Basic Settings</h1>
            </div>

            <div className="flex flex-col gap-6 pl-14">
                <div className="flex flex-row gap-4 items-center">
                    <h3 className="text-nowrap">Game Name</h3>
                    <Input value={name} onChange={e => setName(e.target.value)} />
                </div>
                
                <div className="flex flex-row gap-4 items-center">
                    <h3 className="text-nowrap">Game Description</h3>
                    <Input value={description} onChange={e => setDescription(e.target.value)} />
                </div>
            </div>

            <Separator />

            <div className="w-full py-2">
                <h1 className="font-semibold text-lg">Deployment Settings</h1>
            </div>
                
            { game.deployment ? <div className="flex flex-col gap-6 pl-14">
                <div className="flex flex-row gap-4 items-center">
                    <h3 className="text-nowrap">Players Must Be Logged In To Multyx?</h3>
                    <Switch defaultChecked={forceSignIn} onCheckedChange={v => setForceSignIn(v)} />
                </div>

                <div className="flex flex-row gap-4 items-center">
                    <h3 className="text-nowrap">Maximum Concurrent Players</h3>
                    <Input value={maxPlayers} onChange={e => setMaxPlayers(parseInt(e.target.value))} />
                </div>

                <div className="flex flex-row gap-4 items-center">
                    <h3 className="text-nowrap">Termination Minutes</h3>
                    <Input value={terminationMinutes} onChange={e => setTerminationMinutes(parseInt(e.target.value))} />
                    </div>
                </div>
            : <p>Your game is not deployed yet!</p>}

            <Separator />

            <div className="flex flex-row gap-4 justify-end">
                <Button onClick={callUpdateGame}>Save Changes</Button>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive">Delete Game</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <Button variant="destructive" onClick={() => deleteGame.mutate({ gameId: game.id })}>Delete Game</Button>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
    </div>;
}
