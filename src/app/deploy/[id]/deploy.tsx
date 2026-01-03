"use client";

import { ArrowUpRight, CalendarDays, CircleCheck, Clock, Dice5, Rocket, Save, Sun, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import { Button } from "~/app/components/ui/button";
import { Badge } from "~/app/components/ui/badge";
import { Input } from "~/app/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import type { Creator, Deployment, Game } from "~/server/db/schema";
import { api } from "~/trpc/react";
import { useRouter } from "next/navigation";
import type { DeploymentConfiguration } from "~/server/aws";
import { ScrollArea } from "~/app/components/ui/scroll-area";
import { Separator } from "~/app/components/ui/separator";
import Link from "next/link";
import { Switch } from "~/app/components/ui/switch";
import { DateToString } from "~/lib/utils";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "~/app/components/ui/hover-card";

type ClientDeployConfig = Omit<DeploymentConfiguration, "clientFiles" | "serverFiles"> & {
    tokenType: "standard" | "premium" | null;
}

const TOKEN_COSTS = {
    standard: 1.0,
    premium: 2.0
} as const;


function FinalSettings({ game, config, setConfig, creator }: { 
    game: Game, 
    config: ClientDeployConfig,
    setConfig: React.Dispatch<React.SetStateAction<ClientDeployConfig>>,
    creator: Creator
}) {
    const tokensPerHour = config.tokenType ? TOKEN_COSTS[config.tokenType] : 0;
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

    const toastError = (error: { message: string }) => {
        if(error) return toast({
            title: "Uh oh!",
            description: error.message,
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

    const { mutateAsync: createDeploymentAsync, isPending: isLoadingDeploy } = api.deploy.deploy.useMutation({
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
            // First save the deployment settings (excluding tokenType)
            const { tokenType, ...saveConfig } = config;
            void tokenType;
            await saveDeploymentAsync(saveConfig);

            // Deploy - backend will handle termination if needed
            await createDeploymentAsync({ gameId: game.id });
        } catch (error) {
            toastError(error as { message: string });
        }
    };

    const [imageName, setImageName] = useState("");

    useEffect(() => {
        if(!getUrl || !document.getElementById("preview-image")) return;
        void fetch(getUrl).then(res => res.blob()).then(blob => {
            const previewUrl = URL.createObjectURL(blob);
            const previewElement = document.getElementById("preview-image");
            if (previewElement) {
                previewElement.style.backgroundImage = `url("${previewUrl}")`;
            }
        });
    }, [getUrl]);

    useEffect(() => {
        const file = document.getElementById("image-upload") as HTMLInputElement | null;
        const image = file?.files?.[0];
        if(!file || !image || !document.getElementById("preview-image")) return;

        // Create a preview URL for the uploaded image
        const previewUrl = URL.createObjectURL(image);
        const previewElement = document.getElementById("preview-image");
        if (previewElement) {
            previewElement.style.backgroundImage = `url("${previewUrl}")`;
        }
    }, [imageName]);

    return (<main className="w-full h-full flex flex-row dark:bg-m-primary-blueshift dark:text-m-white">
        <ScrollArea className="flex-1 h-full max-h-[calc(100svh-152px)] p-6 flex flex-col">
            <div className="flex flex-row justify-between">
                <h1 className="flex flex-row gap-2"><Dice5 />{game.name}</h1>
                <p>{game.createdAt.toDateString()}</p>
            </div>

            <div className="flex flex-col gap-6 p-14">
                <div>
                    <div className="flex flex-row gap-4 items-center mb-2">
                        <h3>Add a Token?</h3>
                        <Switch 
                            className="data-[state=checked]:bg-m-primary" 
                            checked={config.tokenType !== null}
                            onCheckedChange={(checked) => {
                                if (checked) {
                                    setConfig({ ...config, tokenType: "standard" });
                                } else {
                                    setConfig({ ...config, tokenType: null });
                                }
                            }}
                        />
                    </div>
                    {config.tokenType !== null && (
                        <div className="mt-2 flex flex-row gap-2 items-center">
                            <Select
                                value={config.tokenType}
                                onValueChange={(value: "standard" | "premium") => setConfig({ ...config, tokenType: value })}
                            >
                                <SelectTrigger className="w-full border-m-primary-ultralight">
                                    <SelectValue placeholder="Select a token type" />
                                </SelectTrigger>
                                <SelectContent className="dark:bg-m-primary-black border-m-white/20 dark:text-m-white">
                                    <SelectGroup>
                                        <SelectLabel>Token Type</SelectLabel>
                                        <SelectItem value="standard">Standard</SelectItem>
                                        <SelectItem value="premium">Premium</SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </div>

                <div>
                    <h3>When Should Multyx Terminate This Game?</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <Clock className="size-4" />
                        <Select
                            defaultValue={config.terminationMinutes.toString()}
                            value={config.terminationMinutes.toString()}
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

                <Separator className="my-4 dark:bg-m-white/20" />

                <div className="w-full text-center py-2">
                    <h1 className="font-semibold text-lg">Player Options</h1>
                </div>

                <div className="flex flex-col gap-6">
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
                                const value = parseInt(e.target.value);
                                setConfig({ ...config, maxPlayers: Math.max(1, Math.min(20000, value)) });
                            }}
                        />
                    </div> }
                </div>

                <Separator className="my-4 dark:bg-m-white/20" />

                <div className="w-full text-center py-2">
                    <h1 className="font-semibold text-lg">Final Options</h1>
                </div>

                <div>
                    <h3>Upload an Image for Your Game? (optional)</h3>
                    <div className="mt-2 flex flex-row gap-2 items-center">
                        <Button onClick={() => {
                            const element = document.getElementById('image-upload');
                            if (element) element.click();
                        }}><Upload className="size-4" />Choose File</Button>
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
                
                <div className="flex flex-row justify-between mt-auto pt-6">
                    <Button onClick={() => {
                        const { tokenType, ...saveConfig } = config;
                        void tokenType;
                        saveDeployment(saveConfig);
                    }} disabled={isLoadingSave || isLoadingDeploy} className="bg-m-primary-shallow w-32">Save<Save /></Button>
                    <Button onClick={handleDeploy} disabled={isLoadingSave || isLoadingDeploy} className="bg-m-primary-dark text-m-white w-32 font-semibold shadow-lg shadow-m-primary-light">Deploy<Rocket /></Button>
                </div>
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
                            <p className="font-semibold text-m-primary-dark dark:text-m-accent">
                                {tokensPerHour > 0 ? `${tokensPerHour.toFixed(2)} token${tokensPerHour.toFixed(2) != "1.00" ? "s" : ""}` : "No token selected"}
                            </p>
                        </div>
                        
                        <div className="flex flex-row">
                            <div className="flex flex-row gap-2 items-center w-72">
                                <Sun className="size-4" />
                                <p>Cost Per Day</p>
                            </div>
                            <p className="font-semibold text-m-primary-dark dark:text-m-accent">
                                {tokensPerHour > 0 ? `${(tokensPerHour*24).toFixed(2)} tokens` : "No token selected"}
                            </p>
                        </div>

                        <div className="flex flex-row">
                            <div className="flex flex-row gap-2 items-center w-72">
                                <CalendarDays className="size-4" />
                                <p>Cost Per Month</p>
                            </div>
                            <p className="font-semibold text-m-primary-dark dark:text-m-accent">
                                {tokensPerHour > 0 ? `${(tokensPerHour*24*365/12).toFixed(2)} tokens` : "No token selected"}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
            <div className="flex-1 flex items-center justify-center p-12 text-m-black">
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
        </ScrollArea>
    </main>)
}

export default function DeployFlow({ game, creator, deployment }: { game: Game, creator: Creator, deployment: Deployment | null }) {
    const [deployConfig, setDeployConfig] = useState({
        gameId: game.id,
        tokenType: null as "standard" | "premium" | null,
        terminationMinutes: deployment?.terminationMinutes ?? 180,
        maxPlayers: deployment?.maxPlayers ?? 0,
        forceSignIn: deployment?.forceSignIn ?? false,
        version: "latest"
    } as ClientDeployConfig);

    return (<main className="flex flex-col h-[calc(100svh-72px)]">
        <FinalSettings game={game} config={deployConfig} setConfig={setDeployConfig} creator={creator} />
    </main>)
}