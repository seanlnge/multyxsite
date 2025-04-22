"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, AlertDialogAction } from "~/app/components/ui/alert-dialog";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Textarea } from "~/app/components/ui/textarea";
import { Switch } from "~/app/components/ui/switch";
import { Game } from "~/server/db/schema";
import { api } from "~/trpc/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/app/components/ui/card";
import { Trash2, ArrowLeft, Pause, Code, RefreshCw, Save, Tag } from "lucide-react";
import Link from "next/link";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "~/app/components/ui/hover-card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "~/app/components/ui/tabs";
import { Badge } from "~/app/components/ui/badge";

export function Settings({ game }: { game: Game }) {
    const { toast } = useToast();
    const router = useRouter();

    const [name, setName] = useState(game.name);
    const [description, setDescription] = useState(game.description);
    const [forceSignIn, setForceSignIn] = useState(game.deployment?.forceSignIn);
    const [maxPlayers, setMaxPlayers] = useState(game.deployment?.maxPlayers);
    const [terminationMinutes, setTerminationMinutes] = useState(game.deployment?.terminationMinutes);
    const [tags, setTags] = useState<string[]>(game.tags?.map(t => t.tag) ?? []);
    const [newTag, setNewTag] = useState("");

    const updateGame = api.game.update.useMutation(); 
    const updateDeployment = api.deploy.save.useMutation();
    const updateTags = api.tags.update.useMutation();
    const terminateDeployment = api.deploy.terminate.useMutation();
    const deployGame = api.deploy.deploy.useMutation();

    const logs = api.deploy.getLogs.useQuery({ gameId: game.id });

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

        await updateTags.mutateAsync({
            gameId: game.id,
            tags,
        });

        toast({
            title: "Success!",
            description: "Your game has been updated successfully",
            duration: 3000,
            className: "bg-green-300",
        });
    }

    const handleAddTag = () => {
        if (newTag.trim() && !tags.includes(newTag.trim())) {
            setTags([...tags, newTag.trim()]);
            setNewTag("");
        }
    };

    const handleRemoveTag = (tagToRemove: string) => {
        setTags(tags.filter(tag => tag !== tagToRemove));
    };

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

    const handleUndeploy = async () => {
        try {
            await terminateDeployment.mutateAsync({ gameId: game.id });
            toast({
                title: "Success!",
                description: "Your game has been undeployed successfully",
                duration: 3000,
                className: "bg-green-300",
            });
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to undeploy the game",
                duration: 3000,
                className: "bg-red-300",
            });
        }
    };

    const handleDeploy = async () => {
        try {
            // First save the current settings
            await callUpdateGame();
            // Then deploy the game
            await deployGame.mutateAsync({ gameId: game.id });
            toast({
                title: "Success!",
                description: "Your game is being deployed",
                duration: 3000,
                className: "bg-green-300",
            });
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to deploy the game",
                duration: 3000,
                className: "bg-red-300",
            });
        }
    };

    return (
        <div className="flex h-[calc(100vh-72px)] w-full bg-[url(/gradient_purple.png)] bg-center bg-cover bg-fixed">
            {/* Left Sidebar */}
            <div className="w-80 bg-white dark:bg-m-primary-blueshift h-[calc(100vh-72px)] border-r-2 border-m-primary-ultralight p-6 pt-8 flex flex-col justify-between">
                <div className="flex flex-col gap-4">
                    <div className="flex flex-row justify-between items-center">
                        <Link href={"/game/" + game.id}>
                            <Button variant="ghost" className="hover:bg-m-primary-ultralight dark:text-m-primary-light hover:text-m-white">
                                <ArrowLeft className="w-4 h-4" />
                            </Button>
                        </Link>
                        <h1 className="text-2xl font-bold dark:text-m-accent-ultralight">{game.name}</h1>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="ghost" className="hover:bg-m-primary-ultralight dark:text-m-primary-light hover:text-m-white">
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This action cannot be undone. This will delete your game and its deployment.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction 
                                        className="bg-red-500 hover:bg-red-600" 
                                        onClick={() => deleteGame.mutate({ gameId: game.id })}
                                    >
                                        Delete Game
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                    </div>
                    <p className="text-m-black dark:text-m-white text-sm line-clamp-4 leading-loose">{game.description}</p>
                </div>

                <div className="mt-auto mb-8">
                    <div className="flex flex-col gap-4 text-m-black dark:text-m-white">
                        <h2 className="text-lg font-semibold text-m-primary-dark dark:text-m-accent-ultralight">Deployment Stats</h2>
                        
                        <div className="flex flex-col gap-2">
                            <div className="flex justify-between items-center">
                                <span className="text-sm">vCPUs</span>
                                <span className="font-mono">{game.deployment?.vCPU || "-"}</span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-sm">Memory (RAM)</span>
                                <span className="font-mono">{game.deployment?.gbRAM || "-"} GB</span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-sm">Region</span>
                                <span className="font-mono">{game.deployment?.region || "-"}</span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-sm">Max Players</span>
                                <span className="font-mono">{game.deployment?.maxPlayers || "∞"}</span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-sm">Auto-Terminate After</span>
                                <span className="font-mono">{game.deployment?.terminationMinutes ? game.deployment?.terminationMinutes + " min" : "Never"}</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className="mt-8 flex flex-col gap-4">
                    <div className="flex gap-4 justify-between">
                        {game.deployment && game.status === "running" && (
                            <HoverCard>
                                <HoverCardTrigger asChild>
                                    <Button className="flex-1 border-none bg-teal-500/40 text-teal-500" onClick={handleDeploy}>
                                        <RefreshCw className="w-4 h-4" />
                                    </Button>
                                </HoverCardTrigger>
                                <HoverCardContent className="w-auto text-sm py-2 px-4 bg-white/50 backdrop-blur-sm border-none shadow-none">
                                    Redeploy your game
                                </HoverCardContent>
                            </HoverCard>
                        )}

                        <HoverCard>
                            <HoverCardTrigger asChild>
                                <Button className="flex-1 border-none bg-orange-500/40 text-orange-500" onClick={() => router.push("/edit/" + game.id)}>
                                    <Code className="w-4 h-4" />
                                </Button>
                            </HoverCardTrigger>
                            <HoverCardContent className="w-auto text-sm py-2 px-4 bg-white/50 backdrop-blur-sm border-none shadow-none">
                                Edit your game's code
                            </HoverCardContent>
                        </HoverCard>

                        <HoverCard>
                            <HoverCardTrigger asChild>
                                <Button className="flex-1 border-none bg-green-500/40 text-green-500" onClick={callUpdateGame}>
                                    <Save className="w-4 h-4" />
                                </Button>
                            </HoverCardTrigger>
                            <HoverCardContent className="w-auto text-sm py-2 px-4 bg-white/50 backdrop-blur-sm border-none shadow-none">
                                Save your changes
                            </HoverCardContent>
                        </HoverCard>
                    </div>
                    {game.status === "failed" || game.status === "undeployed" || game.status === "stopped" && (    
                        <Button className="w-full bg-m-primary-light hover:bg-m-primary-ultralight text-m-white" onClick={handleDeploy}>
                            Deploy Game
                        </Button>
                    )}
                    {game.status === "building" && (
                        <Button className="w-full bg-m-primary-light hover:bg-m-primary-ultralight text-m-white" disabled={true}>
                            Deploying...
                        </Button>
                    )}
                    {game.status === "running" && (
                        <Button className="w-full bg-m-primary-light hover:bg-m-primary-ultralight text-m-white" onClick={handleUndeploy}>
                            Undeploy Game
                        </Button>
                    )}
                </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-8 pt-2">
                <Tabs defaultValue="overview" className="w-full">
                    <TabsList className="w-full dark:bg-m-primary-blueshift">
                        <TabsTrigger value="overview" className="w-full">Overview</TabsTrigger>
                        <TabsTrigger value="settings" className="w-full">Settings</TabsTrigger>
                    </TabsList>
                    <TabsContent value="overview">
                        <div className="flex flex-col gap-6">
                            {/* Status Card */}
                            <div className="flex gap-6 mt-6">
                                <Card className="flex-1 bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white border-m-primary-ultralight">
                                    <CardHeader>
                                        <CardTitle>Status</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex items-center gap-2">
                                            <div className={`h-3 w-3 rounded-full ${
                                                game.status === "running" ? "bg-green-500" :
                                                game.status === "building" ? "bg-yellow-500" :
                                                game.status === "failed" ? "bg-red-500" :
                                                "bg-gray-500"
                                            }`} />
                                            <span className="capitalize">{game.status}</span>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card className="flex-1 bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white border-m-primary-ultralight">
                                    <CardHeader>
                                        <CardTitle>Players</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex justify-between items-center">
                                            <span>Current Players</span>
                                            <span className="font-medium">0/{game.deployment?.maxPlayers ?? 0}</span>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Console Output */}
                            <Card className="col-span-2 bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white border-m-primary-ultralight">
                                <CardHeader>
                                    <CardTitle>Console Output</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="h-[400px] bg-black/90 rounded-lg p-4 font-mono text-sm text-green-400 overflow-y-auto">
                                        <pre>
                                            {logs.data?.map((log, index) => (
                                                <div key={index}>{log}</div>
                                            ))}
                                        </pre>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>
                    <TabsContent value="settings">
                        <div className="space-y-6">
                            <div className="space-y-6">
                                <Card className="w-full bg-m-white text-m-black dark:text-m-white dark:bg-m-primary-blueshift border-m-primary-ultralight">
                                    <CardHeader>
                                        <CardTitle>Game Information</CardTitle>
                                        <CardDescription>Basic information about your game</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">Name</label>
                                            <Input 
                                                autoComplete="off"
                                                value={name}
                                                maxLength={64}
                                                onChange={e => setName(e.target.value)} 
                                                className="w-full border-m-primary-ultralight"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">Description</label>
                                            <Textarea 
                                                autoComplete="off"
                                                value={description} 
                                                maxLength={4096}
                                                onChange={e => setDescription(e.target.value)} 
                                                className="resize-none h-24 w-full border-m-primary-ultralight"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">Tags</label>
                                            <div className="flex flex-wrap gap-2 mb-2">
                                                {tags.map((tag) => (
                                                    <Badge
                                                        key={tag}
                                                        variant="secondary"
                                                        className="flex items-center gap-1"
                                                    >
                                                        {tag}
                                                        <button
                                                            onClick={() => handleRemoveTag(tag)}
                                                            className="ml-1 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                                        >
                                                            <Tag className="h-3 w-3" />
                                                        </button>
                                                    </Badge>
                                                ))}
                                            </div>
                                            <div className="flex gap-2">
                                                <Input
                                                    value={newTag}
                                                    onChange={(e) => setNewTag(e.target.value)}
                                                    placeholder="Add a tag"
                                                    className="flex-1"
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter") {
                                                            e.preventDefault();
                                                            handleAddTag();
                                                        }
                                                    }}
                                                />
                                                <Button onClick={handleAddTag}>Add</Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {game.deployment && (
                                    <Card className="bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white w-full border-m-primary-ultralight">
                                        <CardHeader>
                                            <CardTitle>Deployment Settings</CardTitle>
                                            <CardDescription className="opacity-80">Configure how your game is deployed</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <div className="flex items-center justify-between">
                                                <div className="space-y-0.5">
                                                    <label className="text-sm font-medium">Require Players To Sign In With Multyx</label>
                                                </div>
                                                <Switch 
                                                    checked={forceSignIn} 
                                                    onCheckedChange={setForceSignIn}
                                                    className="data-[state=checked]:bg-m-primary"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-medium">Maximum Players</label>
                                                <Input 
                                                    type="number" 
                                                    value={maxPlayers} 
                                                    onChange={e => setMaxPlayers(parseInt(e.target.value))} 
                                                    className="w-full bg-m-white dark:bg-m-primary-blueshift border-m-primary-ultralight"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-medium">Termination Minutes</label>
                                                <Input 
                                                    type="number" 
                                                    value={terminationMinutes} 
                                                    onChange={e => setTerminationMinutes(parseInt(e.target.value))} 
                                                    className="w-full bg-m-white dark:bg-m-primary-blueshift border-m-primary-ultralight"
                                                />
                                            </div>
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
