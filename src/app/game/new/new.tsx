"use client";

import { useState } from "react";
import { api } from "~/trpc/react";
import { useRouter } from "next/navigation";

import { Card, CardContent, CardHeader } from "~/app/components/card";
import { Input } from "~/app/components/ui/input";
import { Button } from "~/app/components/ui/button";
import { useToast } from "@/components/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { ToastAction } from "~/app/components/ui/toast";


export function NewGameFlow() {
    const router = useRouter();
    const { toast } = useToast();
    const [gname, setGname] = useState("");
    const [loaded, setLoaded] = useState(true);

    const { mutate: mutateUsername } = api.game.create.useMutation({
        onMutate: () => setLoaded(false),

        onSuccess: (response) => {
            setLoaded(true);
            const id = response?.id;

            if(!id) return toast({
                title: "Uh oh!",
                description: response?.error ?? "Unknown error occured, please try again",
                variant: "destructive",
                
                action: <ToastAction altText="okay">Okay</ToastAction>
            });

            router.push("/game/edit/" + id);
        },

        onError: (response) => {
            setLoaded(true);

            return toast({
                title: "Uh oh!",
                description: response?.message ?? "Unknown error occured, please try again",
                variant: "destructive",
                action: <ToastAction altText="okay">Okay</ToastAction>
            });
        }
    });

    const create = () => {
        if(gname == "") return toast({
            title: "Uh oh!",
            description: "Your game must have a name",
            variant: "destructive",
            action: <ToastAction altText="okay">Okay</ToastAction>
        });

        if(gname.length > 255) return toast({
            title: "Uh oh!",
            description: "Your game name cannot be that long",
            variant: "destructive",
            action: <ToastAction altText="okay">Okay</ToastAction>
        });

        mutateUsername({ name: gname });
    }

    return (<main className="flex justify-center items-center min-h-screen">
        <Card className="w-full max-w-xl p-6">
            <CardHeader>
                <h1 className="text-xl font-bold">New Game</h1>
            </CardHeader>
            <CardContent>
                <div className="m-6">
                    <p>What should we call your game?</p>
                    <Input
                        type="text"
                        name="usename"
                        placeholder="Game Name"
                        value={gname}
                        max={255}
                        onChange={e => setGname(e.target.value)}
                    />
                </div>
            </CardContent>
            
            <div className="flex justify-between mt-4">
                <Button onClick={create} disabled={!loaded}>
                    { !loaded && <Loader2 className="animate-spin" /> }
                    Create
                </Button>
            </div>
        </Card>
    </main>);
}