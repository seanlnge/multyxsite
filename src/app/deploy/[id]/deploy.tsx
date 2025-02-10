"use client";

import { ChevronRight, ChevronsLeftRight, Cpu, Dice5, Earth } from "lucide-react";
import { useEffect, useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from "~/app/components/ui/alert-dialog";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { Game, Workspace } from "~/server/db/schema";
import { api } from "~/trpc/react";

const DOCKERFILE = `# Use light-weight language runtime for base image
FROM $BUILD_IMAGE

# Set the working directory
WORKDIR /app

# Copy all the configuration files to container
COPY $CONFIG_FILE_PATTERN .

# Configure container installations before running
RUN $PRE_RUN_COMMANDS

# Copy the rest of the files to the container
COPY . .

# Open the port to let users connect to server
EXPOSE $OPEN_PORT

# Run the code
CMD [$RUN_COMMANDS]`;

function GenerateDockerfile(runCommand: string, technology: string, port: number) {
    const runCommandStr = runCommand
        .split(" ")
        .map(part => `"${part}"`)
        .join(", ");

    const [configFilePattern, buildImage, ...preRunCommands] = (() => {
        if(technology == "javascript") return [
            "package*.json",
            "node:18-alpine",

            // Create package.json if it doesn't already exist, and install packages
            "([ -f package.json ] || npm init -y) && npm install",
            "npm install --production",
        ];

        if(technology == "typescript") return [
            "package*.json tsconfig.json",
            "node:18-alpine",

            // Download tsc, create tsconfig.json, create package.json, and install packages
            "npm install typescript -g",
            "if [ ! -f tsconfig.json ]; then tsc --init; fi",
            "if [ ! -f package.json ]; then npm init -y; fi",
            "npm install --production",
        ];

        // Should never get here
        return [".", "node:18-alpine", "echo fuck"];
    })();

    return DOCKERFILE
        .replaceAll("$BUILD_IMAGE", buildImage)
        .replaceAll("$PRE_RUN_COMMANDS", preRunCommands.join("\nRUN "))
        .replaceAll("$CONFIG_FILE_PATTERN", configFilePattern)
        .replaceAll("$OPEN_PORT", port.toString())
        .replaceAll("$RUN_COMMANDS", runCommandStr);
}

export function DeployFlow(props: { game: Game, workspace: Workspace }) {
    const game = props.game;
    const { toast } = useToast();

    const defaultTech = "javascript";
    const defaultRunCommand = "npm run build";
    const defaultPort = 8080;

    const [status, setStatus] = useState("");
    const [technology, setTechnology] = useState(defaultTech)
    const [runCommand, setRunCommand] = useState(defaultRunCommand);
    const [openPort, setOpenPort] = useState(defaultPort);

    const { mutate: createDeployment } = api.deploy.deploy.useMutation({
        onSuccess: (response) => {
            if(!response) {
                setStatus("");
                return toast({
                    title: "Uh oh!",
                    description: "There was an issue trying to deploy your game! Please try again",
                    variant: "destructive"
                });
            }

            setStatus(response.status);
        },
        onError: (error) => {
            setStatus("");
            return toast({
                title: "Uh oh!",
                description: error.message,
                variant: "destructive"
            });
        }
    });

    const { data } = api.deploy.check.useQuery(
        { gameId: game.id },
        {
            enabled: !!status && status !== "running",
            refetchInterval: 8000,
        }
    );
    useEffect(() => {
        if(data?.status == "failed") {
            setStatus("");
            toast({
                title: "Uh oh!",
                description: "There was an issue trying to deploy your game! Please try again",
                variant: "destructive"
            });
        } else if(data?.status) {
            setStatus(data.status);
        }
    }, [data]);

    async function startDeployment() {
        if(technology !== "javascript" && technology !== "typescript") {
            throw new Error("how tf your technology not in the list");
        }

        createDeployment({
            gameId: game.id,
            technology,
            runCommand
        });

        setStatus("creating");
    }

    return (<main className="w-full h-[calc(100svh-56px)] flex flex-row">
        { status && <AlertDialog defaultOpen>
            <AlertDialogContent className="p-6">
                <AlertDialogHeader>
                    <AlertDialogTitle>Deploying...</AlertDialogTitle>
                    <AlertDialogDescription>
                        {
                            status == "stopped" ? "Pulling old deployment from database" :
                            status == "creating" ? "Sending your game to our servers" :
                            status == "building" ? "Building your project and storing your game files" :
                            status == "deploying" ? "Spinning up your game on our servers" :
                            status == "running" ? 'Completed! Sending you to game homepage' : "uh oh"
                        }
                    </AlertDialogDescription>
                </AlertDialogHeader>
            </AlertDialogContent>
        </AlertDialog>}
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
                    <h3>What Port Should Clients Connect To?</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <ChevronsLeftRight className="w-4 h-4" />
                        <Input defaultValue={defaultPort} onChange={e => setOpenPort(parseInt(e.target.value))} placeholder="8080" />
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

            <Button onClick={startDeployment} disabled={!!status}>Create</Button>
        </div>
        <div className="flex-1 flex flex-col justify-between h-full p-12 bg-sidebar-foreground font-mono text-primary-foreground">
            <div>
                {GenerateDockerfile(runCommand, technology, openPort).split('\n').map((line, i) =>
                    line[0] == "#" ? <h2 key={i} className="text-slate-400">{line}</h2> :
                    line.length == 0 ? <br /> : <h2 key={i}>
                        <span className="text-purple-500">{line.split(' ')[0]}</span>
                        {' ' + line.split(' ').slice(1).join(' ')}
                    </h2>
                )}
            </div>
            <div className="flex flex-row gap-2 items-center">
                <ChevronRight className="w-4 h-4" /> ...
            </div>
        </div>
    </main>); 
}