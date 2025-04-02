"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, AlertDialogAction } from "~/app/components/ui/alert-dialog";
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
                <h1 className="font-bold text-sm">Basic Settings</h1>
            </div>

            <div className="flex flex-col gap-6">
                <div className="flex flex-row gap-4 items-center">
                    <h3 className="text-nowrap font-bold w-48">Name</h3>
                    <Input value={name} onChange={e => setName(e.target.value)} />
                </div>
                
                <div className="flex flex-row gap-4 items-center">
                    <h3 className="text-nowrap font-bold w-48">Description</h3>
                    <Input value={description} onChange={e => setDescription(e.target.value)} />
                </div>
            </div>

            <Separator />

            <div className="w-full py-2">
                <h1 className="font-bold text-sm">Deployment Settings</h1>
            </div>
                
            { game.deployment ? <div className="flex flex-col gap-6">
                <div className="flex flex-row gap-4 items-center">
                    <h3 className="text-nowrap font-bold w-48">Players Must Be Logged In?</h3>
                    <Switch defaultChecked={forceSignIn} onCheckedChange={v => setForceSignIn(v)} />
                </div>

                <div className="flex flex-row gap-4 items-center">
                    <h3 className="text-nowrap font-bold w-48">Maximum Players</h3>
                    <Input value={maxPlayers} onChange={e => setMaxPlayers(parseInt(e.target.value))} />
                </div>

                <div className="flex flex-row gap-4 items-center">
                    <h3 className="text-nowrap font-bold w-48">Termination Minutes</h3>
                    <Input value={terminationMinutes} onChange={e => setTerminationMinutes(parseInt(e.target.value))} />
                </div>
            </div>
            : <div className="flex flex-row gap-4 items-center">
                <p className="font-header">Your game is not deployed yet!</p>
                <Button className="bg-m-primary w-32" onClick={() => router.push("/deploy/" + game.id)}>Deploy</Button>
            </div>}


            <div className="flex flex-row gap-4 justify-end">
                <Button onClick={callUpdateGame}>Save Changes</Button>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive">Delete Game</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription className="text-m-black">
                                This action cannot be undone. This will delete your game and its deployment.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={() => deleteGame.mutate({ gameId: game.id })}>Delete Game</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
    </div>;
}
