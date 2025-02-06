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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { Separator } from "~/app/components/ui/separator";


export function NewGameFlow() {
    const router = useRouter();
    const { toast } = useToast();
    const [gname, setGname] = useState("");
    const [template, setTemplate] = useState("");
    const [githubClient, setGithubClient] = useState("");
    const [githubServer, setGithubServer]= useState("");

    const [loaded, setLoaded] = useState(true);

    const { mutate: createGame } = api.game.create.useMutation({
        onMutate: () => setLoaded(false),

        onSuccess: (response) => {
            const id = response?.id;

            if(!id) return toast({
                title: "Uh oh!",
                description: response?.error ?? "Unknown error occured, please try again",
                variant: "destructive",
                
                action: <ToastAction altText="okay">Okay</ToastAction>
            });

            const workspaceConfig = {
                gameId: id,
                template: template == 'github' ? undefined : template,
                githubRepo: template == 'github' ? {
                    clientRepo: githubClient,
                    serverRepo: githubServer
                } : undefined
            };

            createWorkspace(workspaceConfig);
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

    const { mutate: createWorkspace } = api.workspace.create.useMutation({
        onSuccess: (response) => {
            if(!response?.workspace?.gameId) return toast({
                title: "Uh oh!",
                description: "Unknown error occured, please try again",
                variant: "destructive",
                action: <ToastAction altText="okay">Okay</ToastAction>
            })

            router.push("/game/edit/" + response?.workspace?.gameId);
        }
    })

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

        createGame({ name: gname });
    }

    return (<main className="flex justify-center items-center h-[calc(100vh-56px)]">
        <Card className="w-full max-w-xl p-6">
            <CardHeader>
                <h1 className="text-xl font-bold">New Game</h1>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
                <div>
                    <p>What should we call your game?</p>
                    <Input
                        type="text"
                        name="gamename"
                        placeholder="Game Name"
                        value={gname}
                        max={255}
                        onChange={e => setGname(e.target.value)}
                    />
                </div>

                <div>
                    <p>What template would you like to use?</p>
                    <Select onValueChange={(value) => setTemplate(value)}>
                        <SelectTrigger defaultValue="basic">
                            <SelectValue placeholder="Basic" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="basic">Basic</SelectItem>
                            <SelectItem value="shooter">Shooter</SelectItem>
                            <Separator />
                            <SelectItem value="github">Import from GitHub?</SelectItem>
                        </SelectContent>
                    </Select>

                    {template == 'github' && <div className="mt-4">
                        <Separator />

                        <div className="mt-4">
                            <p>Link to the server code repository</p>
                            <Input
                                placeholder="https://github.com/seanlnge/multyx/examples/squares" 
                                onChange={(e) => setGithubServer(e.target.value)}
                            />
                        </div>

                        <div className="mt-4">
                            <p>Link to the client code repository</p>
                            <Input
                                placeholder="https://github.com/seanlnge/multyx/examples/squares" 
                                onChange={(e) => setGithubClient(e.target.value)}
                            />
                        </div>
                    </div>}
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