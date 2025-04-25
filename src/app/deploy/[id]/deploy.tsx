"use client";

import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, ChevronsLeftRight, CircleCheck, Clock, Cpu, Dice5, Earth, Rocket, Save, Sun, Upload } from "lucide-react";
import { Dispatch, SetStateAction, useEffect, useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import { Button } from "~/app/components/ui/button";
import { Badge } from "~/app/components/ui/badge";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import type { Creator, Deployment, Game } from "~/server/db/schema";
import { api } from "~/trpc/react";
import { GenerateDockerfile } from "./writefile";
import { useRouter } from "next/navigation";
import type { DeploymentConfiguration } from "~/server/aws";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Separator } from "~/app/components/ui/separator";
import Link from "next/link";
import { Switch } from "~/app/components/ui/switch";
import { CalculateTokensPerHour, DateToString } from "~/lib/utils";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "~/app/components/ui/hover-card";

type ClientDeployConfig = Omit<DeploymentConfiguration, "clientFiles" | "serverFiles">

function BuildSettings({ game, config, setConfig }: {
    game: Game,
    config: ClientDeployConfig,
    setConfig: Dispatch<SetStateAction<ClientDeployConfig>>
}) {
    return (<main className="w-full h-full flex flex-row dark:bg-m-primary-blueshift dark:text-m-white">
        <ScrollArea className="flex-1 h-[calc(100svh-152px)] p-6 flex flex-col justify-between">
            <div className="flex flex-row justify-between">
                <h1 className="flex flex-row gap-2"><Dice5 />{game.name}</h1>
                <h1 className="font-semibold text-lg">Build Options</h1>
                <p>{game.createdAt.toDateString()}</p>
            </div>

            <div className="flex flex-col gap-6 p-12">
                <div>
                    <h3>What Technology Are You Using?</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <Cpu className="w-4 h-4" />
                        <Select
                            defaultValue={config.technology}
                            onValueChange={value => setConfig({
                                ...config,
                                technology: value as typeof config.technology
                            })}
                        >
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
                <div>
                    <h3>What Command Runs Your Code?</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <ChevronsLeftRight className="w-4 h-4" />
                        <Input defaultValue={config.runCommand} onChange={e => setConfig({
                            ...config,
                            runCommand: e.target.value
                        })} placeholder="npm run build" />
                    </div>
                </div>
                <div>
                    <h3>What Region To Deploy Game In?</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <Earth className="w-4 h-4" />
                        <Select defaultValue="us-east-2" onValueChange={value => {
                            config.region = value;
                            setConfig(config);
                        }}>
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
        </ScrollArea>
        <ScrollArea className="flex flex-col justify-between h-[calc(100svh-152px)] p-12 bg-m-white-hover dark:bg-m-primary-white/10 font-mono text-m-black dark:text-m-white">
            <div>
                {GenerateDockerfile(config.runCommand, config.technology).split('\n').map((line, i) =>
                    line[0] == "#" ? <h2 key={i} className="text-slate-500">{line}</h2> :
                    line.length == 0 ? <br key={i} /> : <h2 key={i}>
                        <span className="text-purple-500">{line.split(' ')[0]}</span>
                        {' ' + line.split(' ').slice(1).join(' ')}
                    </h2>
                )}
            </div>
        </ScrollArea>
    </main>);
}

function DeploymentSettings({ game, config, setConfig, creator }: {
    game: Game,
    config: ClientDeployConfig,
    setConfig: Dispatch<SetStateAction<ClientDeployConfig>>,
    creator: Creator
}) {
    const [tokensPerHour, setTokensPerHour] = useState(CalculateTokensPerHour(config.vCPU, config.gbRAM));

    /* Deal with template machine options */
    const MachineTemplates = {
        "basic": ["0.125", "0.25"],
        "lightweight": ["0.25", "0.5"],
        "standard": ["0.5", "1"],
        "large": ["1", "2"],
        "heavyweight": ["2", "4"],
        "ultraheavy": ["2", "8"]
    };

    function setMachineOptions(machineOption: keyof typeof MachineTemplates | "custom") {
        if(machineOption == "custom") return setCustomMachine(true);
        setCustomMachine(false);

        const [templateVCPU, templateGBRAM] = MachineTemplates[machineOption];
        setConfig({
            ...config,
            vCPU: templateVCPU as typeof config.vCPU,
            gbRAM: templateGBRAM as typeof config.gbRAM
        });
        setTokensPerHour(CalculateTokensPerHour(templateVCPU!, templateGBRAM!));
    }

    
    /* Deal with custom machine options */
    const [customMachine, setCustomMachine] = useState(false);

    const CustomVCPUtoGBRAM = {
        "0.125": ["0.125", "0.25", "0.5"],
        "0.25": ["0.25", "0.5", "1"],
        "0.5": ["0.5", "1", "2", "3", "4"],
        "1": Array(8).fill(0).map((_, i) => (1+i).toString()),
        "2": Array(15).fill(0).map((_, i) => (2+i).toString()),
    }
    const [customVCPU, setCustomVCPU] = useState("1" as keyof typeof CustomVCPUtoGBRAM);
    const [customGBRAM, setCustomGBRAM] = useState("4" as typeof CustomVCPUtoGBRAM[keyof typeof CustomVCPUtoGBRAM][number]);

    function setCustomMachineOptions(chosenVCPU: string, chosenGBRAM: string) {
        // Custom vCPU was just set, set custom gbRAM
        if(chosenGBRAM == customGBRAM) {
            setCustomVCPU(chosenVCPU as keyof typeof CustomVCPUtoGBRAM);
            chosenGBRAM 
            const arr = CustomVCPUtoGBRAM[chosenVCPU as keyof typeof CustomVCPUtoGBRAM];
            const index = arr.indexOf(customGBRAM);
            chosenGBRAM = arr[index == -1 ? 0 : index]!;
        }
        setCustomGBRAM(chosenGBRAM);

        setConfig({
            ...config,
            vCPU: chosenVCPU as typeof config.vCPU,
            gbRAM: chosenGBRAM as typeof config.gbRAM
        });
        setTokensPerHour(CalculateTokensPerHour(chosenVCPU, chosenGBRAM));
    }

    function getMachineOption() {
        if(config.gbRAM == "0.25" && config.vCPU == "0.125") return "basic";
        if(config.gbRAM == "0.5" && config.vCPU == "0.25") return "lightweight";
        if(config.gbRAM == "1" && config.vCPU == "0.5") return "standard";
        if(config.gbRAM == "2" && config.vCPU == "1") return "large";
        if(config.gbRAM == "4" && config.vCPU == "2") return "heavyweight";
        if(config.gbRAM == "8" && config.vCPU == "2") return "ultraheavy";
        return "custom";
    }

    return (<main className="w-full h-full flex flex-row dark:bg-m-primary-blueshift dark:text-m-white">
        <ScrollArea className="flex-1 h-full max-h-[calc(100svh-152px)] p-6 flex flex-col justify-between">
            <div className="flex flex-row justify-between">
                <h1 className="flex flex-row gap-2"><Dice5 />{game.name}</h1>
                <h1 className="font-semibold text-lg">Machine Options</h1>
                <p>{game.createdAt.toDateString()}</p>
            </div>

            <div className="flex flex-col gap-6 p-14">
                <div>
                    <h3>What Machine Would You Like?</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <Cpu className="w-4 h-4" />
                        <Select
                            defaultValue={getMachineOption()}
                            onValueChange={setMachineOptions}
                        >
                            <SelectTrigger className="w-full border-m-primary-ultralight">
                                <SelectValue placeholder="Select a machine template" />
                            </SelectTrigger>
                            <SelectContent className="dark:bg-m-primary-black border-m-white/20 dark:text-m-white">
                                <SelectGroup>
                                    <SelectLabel>Machine Templates</SelectLabel>
                                    <SelectItem value="basic">Basic <span className="text-m-grey">0.125 vCPUs + 0.25 GBs RAM</span></SelectItem>
                                    <SelectItem value="lightweight">Lightweight <span className="text-m-grey">0.25 vCPUs + 0.5 GB RAM</span></SelectItem>
                                    <Separator />
                                    <SelectItem value="standard">Standard <span className="text-m-grey">0.5 vCPU + 1 GBs RAM</span></SelectItem>
                                    <SelectItem value="large">Large <span className="text-m-grey">1 vCPU + 2 GBs RAM</span></SelectItem>
                                    <SelectItem value="heavyweight">Heavyweight <span className="text-m-grey">2 vCPU + 4 GBs RAM</span></SelectItem>
                                    <Separator />
                                    <SelectItem value="ultraheavy">Ultraheavy <span className="text-m-grey">2 vCPUs + 8 GBs RAM</span></SelectItem>
                                    <Separator />
                                    <SelectItem value="custom">Custom</SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                    { customMachine && <div className="flex flex-col gap-4 py-6">
                        <div className="flex flex-row gap-4 items-center">
                            <h3 className="text-nowrap">Number of vCPUs</h3>
                            <Select
                                defaultValue={config.vCPU}
                                value={customVCPU}
                                onValueChange={value => {
                                    setCustomMachineOptions(value, customGBRAM);
                                }}
                            >
                                <SelectTrigger className="w-full border-m-primary-ultralight">
                                    <SelectValue placeholder="Select a number of vCPUs" />
                                </SelectTrigger>
                                <SelectContent className="dark:bg-m-primary-black border-m-white/20 dark:text-m-white">
                                    <SelectGroup>
                                        <SelectLabel>vCPUs</SelectLabel>
                                        <SelectItem value="0.125">0.125 vCPUs</SelectItem>
                                        <SelectItem value="0.25">0.25 vCPUs</SelectItem>
                                        <SelectItem value="0.5">0.5 vCPUs</SelectItem>
                                        <SelectItem value="1">1 vCPU</SelectItem>
                                        <SelectItem value="2">2 vCPUs</SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-row gap-4 items-center">
                            <h3 className="text-nowrap">Amount of RAM</h3>
                            <Select
                                defaultValue={(() => {
                                    const arr = CustomVCPUtoGBRAM[customVCPU];
                                    const index = arr.indexOf(config.gbRAM);
                                    return arr[index == -1 ? 0 : index];
                                })()}
                                value={customGBRAM}
                                onValueChange={value => {
                                    setCustomMachineOptions(customVCPU, value);
                                }}
                            >
                                <SelectTrigger className="w-full border-m-primary-ultralight">
                                    <SelectValue placeholder="Select an amount of RAM" />
                                </SelectTrigger>
                                <SelectContent className="max-h-48 dark:bg-m-primary-black border-m-white/20 dark:text-m-white">
                                    <SelectGroup>
                                        <SelectLabel>GBs RAM</SelectLabel>
                                        {
                                            CustomVCPUtoGBRAM[customVCPU].map((gbs, i) =>
                                                <SelectItem value={gbs} key={i}>
                                                    {gbs} GB{gbs != "1" && "s"} RAM
                                                </SelectItem>
                                            )
                                        }
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>
                    </div> }
                </div>

                <div>
                    <h3>When Should Multyx Terminate This Game?</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <Clock className="size-4" />
                        <Select
                            defaultValue={"60"}
                            onValueChange={value => setConfig({ ...config, terminationMinutes: parseInt(value) })}
                        >
                            <SelectTrigger className="w-full border-m-primary-ultralight">
                                <SelectValue placeholder="Select a time until termination" />
                            </SelectTrigger>
                            <SelectContent className="dark:bg-m-primary-black border-m-white/20 dark:text-m-white">
                                <SelectGroup>
                                    <SelectLabel>Termination Time</SelectLabel>
                                    <SelectItem value="15">15 Minutes of Inactivity</SelectItem>
                                    <SelectItem value="60">1 Hour of Inactivity</SelectItem>
                                    <SelectItem value="180">3 Hours of Inactivity</SelectItem>
                                    <SelectItem value="1440">1 Day of Inactivity</SelectItem>
                                    <Separator />
                                    <SelectItem value="0">Always On <span className="text-m-grey px-2">Game will not shut down</span></SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            <Separator className="my-4 dark:bg-m-white/20" />

            <div className="w-full text-center py-2">
                <h1 className="font-semibold text-lg">Player Options</h1>
            </div>

            <div className="flex flex-col gap-6 p-14 pt-6">
                <div className="flex flex-row gap-4 items-center">
                    <h3>Players Must Be Logged In To Multyx?</h3>
                    <Switch className="data-[state=checked]:bg-m-primary" defaultChecked={config.forceSignIn} onCheckedChange={v => setConfig({ ...config, forceSignIn: v })} />
                </div>
                <div className="flex flex-row gap-4 items-center">
                    <h3>Set a Maximum Player Count?</h3>
                    <Switch className="data-[state=checked]:bg-m-primary" defaultChecked={config.maxPlayers != 0} onCheckedChange={v => setConfig({ ...config, maxPlayers: v ? 10 : 0 })} />
                </div>
                { config.maxPlayers !== 0 && <div className="flex flex-row gap-4 items-center">
                    <h3>Maximum Concurrent Players</h3>
                    <Input
                        className="w-48"
                        type="number"
                        value={Number.isNaN(config.maxPlayers) ? "" : config.maxPlayers}
                        onChange={e => {
                            let value = parseInt(e.target.value);
                            setConfig({ ...config, maxPlayers: Math.max(1, Math.min(20000, value)) });
                        }}
                    />
                </div> }
            </div>
        </ScrollArea>
        <ScrollArea className="p-20 h-full bg-m-white-hover dark:bg-m-primary-white/10">
            <div className="flex flex-col justify-center gap-12">
                <div>
                    <h3 className="font-semibold">Your Deploy Tokens</h3>
                    <div className="flex flex-row mt-2">
                        <p className="w-72">You have <span className="font-semibold text-m-primary-dark dark:text-m-accent">{creator.deployTokens}</span> tokens</p>
                        <Link href="/pricing" className="flex items-center font-normal text-sm text-m-primary-dark underline underline-offset-4 hover:text-m-primary-ultradark dark:text-m-white transition-colors">
                            Get More
                            <ArrowUpRight className="w-4 h-4 m-0 p-0" />
                        </Link>
                    </div>
                </div>
                <div>
                    <h3 className="font-semibold">Costs of Deployment</h3>
                    <div className="flex flex-col gap-6 mt-2">
                        <div className="flex flex-row">
                            <div className="flex flex-row gap-2 items-center w-72">
                                <Clock className="size-4" />
                                <p>Cost Per Hour</p>
                            </div>
                            <p className="font-semibold text-m-primary-dark dark:text-m-accent">{tokensPerHour.toFixed(2)} token{tokensPerHour.toFixed(2) != "1" && "s"}</p>
                        </div>
                        
                        <div className="flex flex-row">
                            <div className="flex flex-row gap-2 items-center w-72">
                                <Sun className="size-4" />
                                <p>Cost Per Day</p>
                            </div>
                            <p className="font-semibold text-m-primary-dark dark:text-m-accent">{(tokensPerHour*24).toFixed(2)} tokens</p>
                        </div>

                        <div className="flex flex-row">
                            <div className="flex flex-row gap-2 items-center w-72">
                                <CalendarDays className="size-4" />
                                <p>Cost Per Month</p>
                            </div>
                            <p className="font-semibold text-m-primary-dark dark:text-m-accent">{(tokensPerHour*24*365/12).toFixed(2)} tokens</p>
                        </div>
                    </div>
                </div>
            </div>
        </ScrollArea>
    </main>);
}

function FinalSettings({ game, config }: { game: Game, config: ClientDeployConfig }) {
    const { toast } = useToast();
    const router = useRouter();
    const [tags, setTags] = useState<string[]>(game.tags?.map(t => t.tag) ?? []);
    const [tagInput, setTagInput] = useState("");

    const { data: getUrl } = api.game.getPresignedImageGetUrl.useQuery({ gameId: game.id });
    const { data: putUrl } = api.game.getPresignedImagePutUrl.useQuery({ gameId: game.id });

    const handleTagInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setTagInput(value);
        
        // If the last character is a space or comma, add the tag
        if (value.endsWith(" ") || value.endsWith(",")) {
            const newTag = value.slice(0, -1).trim();
            if (newTag && !tags.includes(newTag)) {
                setTags([...tags, newTag]);
                setTagInput("");
            }
        }
    };

    const removeTag = (tagToRemove: string) => {
        setTags(tags.filter(tag => tag !== tagToRemove));
    };

    const storeImage = async () => {
        if(!putUrl) return;

        const file = document.getElementById("image-upload") as HTMLInputElement;
        if(!file?.files?.length) return;

        const image = file.files[0];
        const response = await fetch(putUrl, { method: "PUT", body: image });
        if(!response.ok) toast({
            title: "Uh oh!", 
            description: "There was an issue trying to upload your image",
            duration: 3000,
            variant: "destructive"
        });
    }

    const toastError = (error: any) => {
        if(error) return toast({
            title: "Uh oh!",
            description: error?.message ?? "There was an issue trying to deploy your code",
            duration: 3000,
            variant: "destructive"
        });
    }

    const { mutate: saveDeployment, mutateAsync: saveDeploymentAsync, isPending: isLoadingSave } = api.deploy.save.useMutation({
        onMutate: storeImage,
        onError: toastError,
        onSuccess: () => {
            toast({
                title: "Success!",
                description: "Your game has been saved",
                className: "bg-green-300",
                duration: 3000
            });
        }
    });

    const { mutate: createDeployment, isPending: isLoadingDeploy } = api.deploy.deploy.useMutation({
        onError: toastError,
        onSuccess: () => {
            toast({
                title: "Success!",
                description: "Your game is being deployed",
                className: "bg-green-300",
                duration: 3000
            });

            router.push("/game/" + game.id);
        }
    });

    const handleDeploy = async () => {
        try {
            // First save the deployment settings
            await saveDeploymentAsync({ ...config });
            // Then deploy the game
            createDeployment({ gameId: game.id });
        } catch (error) {
            toastError(error);
        }
    };

    const [imageName, setImageName] = useState("");

    useEffect(() => {
        if(!getUrl || !document.getElementById("preview-image")) return;
        fetch(getUrl).then(res => res.blob()).then(blob => {
            const previewUrl = URL.createObjectURL(blob);
            document.getElementById("preview-image")!.style.backgroundImage = `url("${previewUrl}")`;
        });
    }, [getUrl]);

    useEffect(() => {
        const file = document.getElementById("image-upload") as HTMLInputElement | null;
        const image = file?.files?.[0];
        if(!file || !image || !document.getElementById("preview-image")) return;

        // Create a preview URL for the uploaded image
        const previewUrl = URL.createObjectURL(image);
        document.getElementById("preview-image")!.style.backgroundImage = `url("${previewUrl}")`;
    }, [imageName]);

    return (<main className="h-full flex justify-center items-center dark:bg-m-primary-blueshift dark:text-m-white">
        <div className="flex flex-row w-full">
            <div className="flex-1 flex flex-col gap-8 p-12 px-32">
            <div className="w-full text-center py-2">
                <h1 className="font-semibold text-lg">Final Options</h1>
            </div>
                <div>
                    <h3>Upload an Image for Your Game? (optional)</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <Button onClick={() => document.getElementById('image-upload')!.click()}><Upload className="size-4" />Choose File</Button>
                        <Input onChange={e => setImageName(e.target.value.split("\\").pop() ?? "No file chosen")} type="file" accept="image/*" id="image-upload" className="hidden"/>
                    </div>
                </div>

                <div>
                    <h3>Add Tags to Your Game (optional)</h3>
                    <div className="mt-2 flex flex-col gap-2">
                        <Input 
                            value={tagInput}
                            onChange={handleTagInput}
                            placeholder="Type a tag and press space or comma"
                        />
                        <div className="flex flex-wrap gap-2">
                            {tags.map((tag, index) => (
                                <Badge key={index} variant="secondary" className="flex items-center gap-1 bg-m-primary-shallowultralight">
                                    <span>{tag}</span>
                                    <button 
                                        onClick={() => removeTag(tag)}
                                        className="text-m-black hover:text-m-primary-dark"
                                    >
                                        ×
                                    </button>
                                </Badge>
                            ))}
                        </div>
                    </div>
                </div>
                
                <div className="flex flex-row justify-between mt-auto">
                    <Button onClick={() => saveDeployment({ ...config })} disabled={isLoadingSave || isLoadingDeploy} className="bg-m-primary-shallow w-32">Save<Save /></Button>
                    <Button onClick={handleDeploy} disabled={isLoadingSave || isLoadingDeploy} className="bg-m-primary-dark text-m-white w-32 font-semibold shadow-lg shadow-m-primary-light">Deploy<Rocket /></Button>
                </div>
            </div>
            <div className="flex-1 flex items-center justify-center p-48 h-[calc(100vh-152px)] text-m-black">
                <div id="preview-image" className="w-full bg-center bg-cover aspect-square p-8 shadow-xl hover:shadow-2xl hover:cursor-pointer flex flex-col duration-300">
                    <div className="flex">
                        <h1 className="text-lg mr-auto">{game.name}</h1>
                        <HoverCard>
                            <HoverCardTrigger asChild>
                                <div>
                                    <p className="ml-auto text-m-accent"><CircleCheck /></p>
                                </div>
                            </HoverCardTrigger>
                            <HoverCardContent className="w-auto">
                                <p className="text-nowrap text-sm">This game is up and running</p>
                            </HoverCardContent>
                        </HoverCard>
                    </div>
                    <p className="py-2">{Math.round(Math.random() * config.maxPlayers / 3 + config.maxPlayers / 2)}{config.maxPlayers != 0 ? " / " + config.maxPlayers : ""} players</p>
                    <div className="mt-auto flex items-center">
                        <p className="font-header text-m-accent font-medium">{DateToString(game.createdAt)}</p>
                        <Button className="ml-auto w-24">View</Button>
                    </div>
                </div>
            </div>
        </div>
    </main>)
}

export default function DeployFlow({ game, creator, deployment }: { game: Game, creator: Creator, deployment: Deployment | null }) {
    const [page, setPage] = useState(0);

    const [deployConfig, setDeployConfig] = useState({
        gameId: game.id,
        technology: deployment?.technology ?? "javascript",
        runCommand: deployment?.runCommand ?? "npm run build",
        vCPU: deployment?.vCPU ?? "0.25",
        gbRAM: deployment?.gbRAM ?? "0.5",
        region: deployment?.region ?? "us-east-2",
        terminationMinutes: deployment?.terminationMinutes ?? 180,
        maxPlayers: deployment?.maxPlayers ?? 0,
        forceSignIn: deployment?.forceSignIn ?? false,
    } as ClientDeployConfig);

    return (<main className="flex flex-col h-[calc(100svh-72px)]">
        <div className="flex-1">
            { page == 0 && <BuildSettings game={game} config={deployConfig} setConfig={setDeployConfig} /> }
            { page == 1 && <DeploymentSettings game={game} config={deployConfig} setConfig={setDeployConfig} creator={creator} /> }
            { page == 2 && <FinalSettings game={game} config={deployConfig} /> }
        </div>
        <div className="h-20 flex flex-row items-center px-8 py-4 bg-m-accent-ultralight text-m-black">
            <p className="mr-auto text-lg font-medium">Deploying <span className="text-m-primary-dark">{game.name}</span></p>
            <div className="ml-auto flex flex-row gap-6">
                <Button variant="ghost" onClick={() => setPage(Math.max(0, page-1))} disabled={page == 0}><ChevronLeft className="size-8" /></Button>
                <Button variant="ghost" onClick={() => setPage(Math.min(2, page+1))} disabled={page == 2}><ChevronRight className="size-8" /></Button>
            </div>
        </div>
    </main>)
}