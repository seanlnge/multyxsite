"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, AlertDialogAction } from "~/app/components/ui/alert-dialog";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Textarea } from "~/app/components/ui/textarea";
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
        <div className="bg-[url(/gradient_dream.png)] h-64 w-full bg-fixed p-8 pl-32 flex flex-row">
            <div className="flex flex-col gap-2 items-center justify-center">
                <h1 className="text-3xl mr-auto font-bold w-full">Settings for {game.name}</h1>
                <p className="text-m-accent-ultralight w-full">{game.description}</p>
            </div>
            <div className="ml-auto flex flex-row gap-2 items-end justify-end">
                <Button onClick={callUpdateGame}>Save</Button>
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

        <div className="h-full p-32 pt-8 bg-m-white flex flex-col gap-6">
            <div>
                <h4 className="text-nowrap font-bold w-48">Name</h4>
                <Input value={name} onChange={e => setName(e.target.value)} />
            </div>

            <div>
                <h4 className="text-nowrap font-bold w-48">Description</h4>
                <Textarea className="resize-none h-24" value={description} onChange={e => setDescription(e.target.value)} />
            </div>

            <Separator />
                
            { game.deployment && <div className="flex flex-col gap-6">
                <div>
                    <h4 className="text-nowrap font-bold w-48">Players Must Be Logged In?</h4>
                    <Switch defaultChecked={forceSignIn} onCheckedChange={v => setForceSignIn(v)} />
                </div>

                <div>
                    <h4 className="text-nowrap font-bold w-48">Maximum Players</h4>
                    <Input value={maxPlayers} onChange={e => setMaxPlayers(parseInt(e.target.value))} />
                </div>

                <div>
                    <h4 className="text-nowrap font-bold w-48">Termination Minutes</h4>
                    <Input value={terminationMinutes} onChange={e => setTerminationMinutes(parseInt(e.target.value))} />
                </div>
            </div> }
        </div>
    </div>;
}
