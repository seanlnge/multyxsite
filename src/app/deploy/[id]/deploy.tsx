"use client";

import { ChevronsLeftRight, Cpu, Dice5, Earth } from "lucide-react";
import { useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { Game, Workspace } from "~/server/db/schema";
import { api } from "~/trpc/react";
import { GenerateDockerfile } from "./writefile";
import { useRouter } from "next/navigation";

export function DeployFlow(props: { game: Game, workspace: Workspace }) {
    const game = props.game;
    const { toast } = useToast();
    const router = useRouter();

    const defaultTech = "javascript";
    const defaultRunCommand = "npm run build";

    const [technology, setTechnology] = useState(defaultTech)
    const [runCommand, setRunCommand] = useState(defaultRunCommand);

    const { mutate: createDeployment, isPending } = api.deploy.deploy.useMutation({
        onSuccess: (response) => {
            if(!response) {
                return toast({
                    title: "Uh oh!",
                    description: "There was an issue trying to deploy your game! Please try again",
                    variant: "destructive"
                });
            }

            router.push("/game/" + game.id);
        },
        onError: (error) => {
            return toast({
                title: "Uh oh!",
                description: error.message,
                variant: "destructive"
            });
        }
    });

    async function startDeployment() {
        if(technology !== "javascript" && technology !== "typescript") {
            throw new Error("how tf your technology not in the list");
        }

        createDeployment({
            gameId: game.id,
            technology,
            runCommand
        });
    }

    return (<main className="w-full h-[calc(100svh-56px)] flex flex-row">
        <div className="flex-1 h-full p-6 flex flex-col justify-between border-r-2 border-accent-foreground">
            <div className="flex flex-row justify-between">
                <h1 className="flex flex-row gap-2"><Dice5 />{game.name}</h1>
                <p>{game.createdAt.toDateString()}</p>
            </div>

            <div className="flex flex-col gap-6 p-12">
                <div className="">
                    <h3>What Technology Are You Using?</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <Cpu className="w-4 h-4" />
                        <Select defaultValue={defaultTech} onValueChange={value => setTechnology(value)}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select a technology" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    <SelectLabel>Technologies</SelectLabel>
                                    <SelectItem value="javascript">Javascript + Node.js</SelectItem>
                                    <SelectItem value="typescript">Typescript + Node.js</SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="">
                    <h3>What Command Runs Your Code?</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <ChevronsLeftRight className="w-4 h-4" />
                        <Input defaultValue={defaultRunCommand} onChange={e => setRunCommand(e.target.value)} placeholder="npm run build" />
                    </div>
                </div>
                <div className="">
                    <h3>What Region To Deploy Game In?</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <Earth className="w-4 h-4" />
                        <Select defaultValue="us-east-2" onValueChange={() => {}}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select a region" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    <SelectLabel>Regions</SelectLabel>
                                    <SelectItem value="us-east-2">Eastern US</SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            <Button onClick={startDeployment} disabled={isPending}>Create</Button>
        </div>
        <div className="flex-1 flex flex-col justify-between h-full p-12 bg-sidebar-foreground font-mono text-primary-foreground">
            <div>
                {GenerateDockerfile(runCommand, technology).split('\n').map((line, i) =>
                    line[0] == "#" ? <h2 key={i} className="text-slate-400">{line}</h2> :
                    line.length == 0 ? <br key={i} /> : <h2 key={i}>
                        <span className="text-purple-500">{line.split(' ')[0]}</span>
                        {' ' + line.split(' ').slice(1).join(' ')}
                    </h2>
                )}
            </div>
        </div>
    </main>); 
}