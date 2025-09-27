"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useReducer } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, AlertDialogAction } from "~/app/components/ui/alert-dialog";
import { Button } from "~/app/components/ui/button";
import { Input } from "~/app/components/ui/input";
import { Textarea } from "~/app/components/ui/textarea";
import { Checkbox } from "~/app/components/ui/checkbox";
import { api } from "~/trpc/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/app/components/ui/card";
import { Trash2, ArrowLeft, Code, RefreshCw, Save, Tag, AlertCircle, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "~/app/components/ui/hover-card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "~/app/components/ui/tabs";
import { Badge } from "~/app/components/ui/badge";

import { type Deployment, type Game } from "~/server/db/schema";
import { type DeploymentCache } from "~/server/aws/redis";
import { CalculateTokensPerHour, UnixToHourString } from "~/lib/utils";

// Merged deployment type that combines savedDeployment and currentDeployment
type MergedDeployment = {
    // From Deployment (savedDeployment)
    gameId?: number;
    createdById?: string;
    createdAt?: Date;
    updatedAt?: Date;
    vCPU?: string;
    gbRAM?: string;
    terminationMinutes?: number;
    maxPlayers?: number;
    forceSignIn?: boolean;
    version?: string;
    // From DeploymentCache (currentDeployment) - with renamed properties
    players?: number;
    status?: string;
    vcpu?: string;
    gbram?: string;
    serverFolderHash?: string;
    clientFolderHash?: string;
    tokensUsed?: number;
};

type SettingsState = {
    name: string;
    tagline: string;
    description: string;
    forceSignIn: boolean;
    maxPlayers: number;
    terminationMinutes: number;
    hasMaxPlayers: boolean;
    hasTermination: boolean;
    tags: string[];
    newTag: string;
    changed: boolean;
};

type SettingsAction = 
    | { type: 'SET_NAME'; payload: string }
    | { type: 'SET_TAGLINE'; payload: string }
    | { type: 'SET_DESCRIPTION'; payload: string }
    | { type: 'SET_FORCE_SIGN_IN'; payload: boolean }
    | { type: 'SET_MAX_PLAYERS'; payload: number }
    | { type: 'SET_TERMINATION_MINUTES'; payload: number }
    | { type: 'SET_HAS_MAX_PLAYERS'; payload: boolean }
    | { type: 'SET_HAS_TERMINATION'; payload: boolean }
    | { type: 'SET_TAGS'; payload: string[] }
    | { type: 'SET_NEW_TAG'; payload: string }
    | { type: 'ADD_TAG'; payload: string }
    | { type: 'REMOVE_TAG'; payload: string }
    | { type: 'RESET'; payload: { game: Game; deployment: Deployment | null } }
    | { type: 'SET_CHANGED'; payload: boolean };

const initialState = (game: Game, deployment: Deployment | null): SettingsState => ({
    name: game.name,
    tagline: game.tagline ?? "",
    description: game.description ?? "",
    forceSignIn: deployment?.forceSignIn ?? false,
    maxPlayers: deployment?.maxPlayers ?? 0,
    terminationMinutes: deployment?.terminationMinutes ?? 0,
    hasMaxPlayers: (deployment?.maxPlayers ?? 0) !== 0,
    hasTermination: (deployment?.terminationMinutes ?? 0) !== 0,
    tags: game.tags?.map(t => t.tag) ?? [],
    newTag: "",
    changed: false,
});

const settingsReducer = (state: SettingsState, action: SettingsAction): SettingsState => {
    switch (action.type) {
        case 'SET_NAME':
            return { ...state, name: action.payload, changed: true };
        case 'SET_TAGLINE':
            return { ...state, tagline: action.payload, changed: true };
        case 'SET_DESCRIPTION':
            return { ...state, description: action.payload, changed: true };
        case 'SET_FORCE_SIGN_IN':
            return { ...state, forceSignIn: action.payload, changed: true };
        case 'SET_MAX_PLAYERS':
            return { ...state, maxPlayers: action.payload, changed: true };
        case 'SET_TERMINATION_MINUTES':
            return { ...state, terminationMinutes: action.payload, changed: true };
        case 'SET_HAS_MAX_PLAYERS':
            return { 
                ...state, 
                hasMaxPlayers: action.payload,
                changed: true 
            };
        case 'SET_HAS_TERMINATION':
            return { 
                ...state, 
                hasTermination: action.payload,
                changed: true 
            };
        case 'SET_TAGS':
            return { ...state, tags: action.payload, changed: true };
        case 'SET_NEW_TAG':
            return { ...state, newTag: action.payload };
        case 'ADD_TAG':
            if (action.payload.trim() && !state.tags.includes(action.payload.trim())) {
                return { 
                    ...state, 
                    tags: [...state.tags, action.payload.trim()], 
                    newTag: "",
                    changed: true 
                };
            }
            return state;
        case 'REMOVE_TAG':
            return { 
                ...state, 
                tags: state.tags.filter(tag => tag !== action.payload),
                changed: true 
            };
        case 'RESET':
            return initialState(action.payload.game, action.payload.deployment);
        case 'SET_CHANGED':
            return { ...state, changed: action.payload };
        default:
            return state;
    }
};

export function Settings({ game, savedDeployment, currentDeployment }: { game: Game, savedDeployment: Deployment | null, currentDeployment: DeploymentCache | null }) {
    const { toast } = useToast();
    const router = useRouter();
    const { data: status } = api.game.getStatus.useQuery({ gameId: game.id }, { refetchInterval: 1000 });

    const [state, dispatch] = useReducer(settingsReducer, initialState(game, savedDeployment));

    const [deploymentNotPublished, setDeploymentNotPublished] = useState(savedDeployment?.forceSignIn != currentDeployment?.forceSignIn ||
                    savedDeployment?.maxPlayers != currentDeployment?.maxPlayers ||
                    savedDeployment?.terminationMinutes != currentDeployment?.terminationMinutes);
    
    useEffect(() => {
        setDeploymentNotPublished(savedDeployment?.forceSignIn != currentDeployment?.forceSignIn ||
                    savedDeployment?.maxPlayers != currentDeployment?.maxPlayers ||
                    savedDeployment?.terminationMinutes != currentDeployment?.terminationMinutes);
    }, [savedDeployment, currentDeployment]);

    const updateGame = api.game.update.useMutation(); 
    const updateDeployment = api.deploy.save.useMutation();
    const updateTags = api.tags.update.useMutation();
    const terminateDeployment = api.deploy.terminate.useMutation();
    const deployGame = api.deploy.deploy.useMutation();

    const logs = api.deploy.getLogs.useQuery({ gameId: game.id });

    const callUpdateGame = async () => {
        if(!state.changed) return;
        dispatch({ type: 'SET_CHANGED', payload: false });

        await updateGame.mutateAsync({
            gameId: game.id,
            name: state.name,
            tagline: state.tagline,
            description: state.description,
        });

        if(!savedDeployment) {
            return toast({
                title: "Success!",
                description: "Your game has been updated successfully",
                duration: 3000,
                className: "bg-green-300",
            });
        }

        await updateDeployment.mutateAsync({
            gameId: game.id,
            vCPU: savedDeployment.vCPU,
            gbRAM: savedDeployment.gbRAM,
            terminationMinutes: state.hasTermination ? state.terminationMinutes : 0,
            maxPlayers: state.hasMaxPlayers ? state.maxPlayers : 0,
            forceSignIn: state.forceSignIn,
        });

        await updateTags.mutateAsync({
            gameId: game.id,
            tags: state.tags,
        });

        toast({
            title: "Success!",
            description: "Your game has been updated successfully",
            duration: 3000,
            className: "bg-green-300",
        });
    }

    const handleAddTag = () => {
        dispatch({ type: 'ADD_TAG', payload: state.newTag });
    };

    const handleRemoveTag = (tagToRemove: string) => {
        dispatch({ type: 'REMOVE_TAG', payload: tagToRemove });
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
        } catch {
            toast({
                title: "Error",
                description: "Failed to undeploy the game",
                duration: 3000,
                variant: "destructive",
            });
        }
    };

    // Wait for the game to be stopped, failed, or undeployed before redeploying
    const [redeploying, setRedeploying] = useState(false);
    useEffect(() => {
        if(!redeploying) return;
        if(status != "stopped" && status != "failed" && status != "undeployed") return;

        setRedeploying(false);
        void deployGame.mutateAsync({ gameId: game.id }).then(() => {
            toast({
                title: "Success!",
                description: "Your game is being deployed",
                duration: 3000,
                className: "bg-green-300",
            });
        });
    }, [deployGame, game.id, status, toast, redeploying]);

    const [now, setNow] = useState(Date.now());
    useEffect(() => {
        const interval = setInterval(() => {
            setNow(Date.now());
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const handleDeploy = async () => {
        try {
            // First save the current settings
            await callUpdateGame();
            if(status == "running") await handleUndeploy();
            setRedeploying(true);
        } catch {
            toast({
                title: "Error",
                description: "Failed to deploy the game",
                duration: 3000,
                variant: "destructive",
            });
        }
    };

    const deployment: MergedDeployment = { ...currentDeployment };
    if (savedDeployment) {
        // Merge savedDeployment properties into deployment
        if (savedDeployment.vCPU) deployment.vcpu = savedDeployment.vCPU;
        if (savedDeployment.gbRAM) deployment.gbram = savedDeployment.gbRAM;
        if (savedDeployment.terminationMinutes !== undefined) deployment.terminationMinutes = savedDeployment.terminationMinutes;
        if (savedDeployment.maxPlayers !== undefined) deployment.maxPlayers = savedDeployment.maxPlayers;
        if (savedDeployment.forceSignIn !== undefined) deployment.forceSignIn = savedDeployment.forceSignIn;
        if (savedDeployment.version) deployment.version = savedDeployment.version;
    }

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
                        <h1 className="text-2xl font-bold dark:text-m-accent-ultralight">{state.name}</h1>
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
                    <p className="text-m-black dark:text-m-white text-sm line-clamp-4 leading-loose">{state.description}</p>
                </div>

                <div className="mt-auto mb-8">
                    <div className="flex flex-col gap-4 text-m-black dark:text-m-white">
                        <div className="flex flex-row gap-2 items-center">
                            <h2 className="text-lg font-header font-semibold text-m-primary-dark dark:text-m-accent-ultralight">Deployment Stats</h2>
                            {currentDeployment && deploymentNotPublished && (
                                <HoverCard>
                                    <HoverCardTrigger asChild>
                                        <AlertCircle className="text-amber-600 dark:text-amber-300 hover:scale-105 transition-all duration-200 rounded-full" />
                                    </HoverCardTrigger>
                                    <HoverCardContent className="w-auto text-sm py-2 px-4 bg-white/50 backdrop-blur-sm border-none shadow-none">
                                        Changes have been made to the deployment settings that have not been published. Redeploy your game to publish these changes.
                                    </HoverCardContent>
                                </HoverCard>
                            )}
                        </div>
                        
                        <div className="flex flex-col gap-2">
                            <div className="flex justify-between items-center">
                                <span className="text-sm">vCPUs</span>
                                <span className="font-mono">{deployment?.vcpu ?? "-"}</span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-sm">Memory (RAM)</span>
                                <span className="font-mono">{deployment?.gbram ?? "-"} GB</span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-sm">Max Players</span>
                                <span className="font-mono">{deployment?.maxPlayers ?? "∞"}</span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-sm">Auto-Terminate After</span>
                                <span className="font-mono">{deployment?.terminationMinutes ? deployment?.terminationMinutes + " min" : "Never"}</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className="mt-8 flex flex-col gap-4">
                    <div className="flex gap-4 justify-between">
                        {savedDeployment && status === "running" && (
                            <HoverCard>
                                <HoverCardTrigger asChild>
                                    <Button className="flex-1 border-none bg-teal-500/70 hover:bg-teal-500 text-white" onClick={handleDeploy}>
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
                                <Button className="flex-1 border-none bg-orange-500/70 hover:bg-orange-500 text-white" onClick={() => router.push("/edit/" + game.id)}>
                                    <Code className="w-4 h-4" />
                                </Button>
                            </HoverCardTrigger>
                            <HoverCardContent className="w-auto text-sm py-2 px-4 bg-white/50 backdrop-blur-sm border-none shadow-none">
                                Edit your game&apos;s code
                            </HoverCardContent>
                        </HoverCard>

                        <HoverCard>
                            <HoverCardTrigger asChild>
                                <Button className="flex-1 border-none bg-purple-500/70 hover:bg-purple-500 text-white" onClick={() => dispatch({ type: 'RESET', payload: { game, deployment: savedDeployment } })}>
                                    <RefreshCw className="w-4 h-4" />
                                </Button>
                            </HoverCardTrigger>
                            <HoverCardContent className="w-auto text-sm py-2 px-4 bg-white/50 backdrop-blur-sm border-none shadow-none">
                                Reset all changes
                            </HoverCardContent>
                        </HoverCard>

                        <HoverCard>
                            <HoverCardTrigger asChild>
                                <Button className={`flex-1 border-none ${state.changed ? "bg-green-500/70 hover:bg-green-500 text-white" : "bg-green-500/20 hover:bg-green-500/20 text-green-500"}`} disabled={!state.changed} onClick={callUpdateGame}>
                                    <Save className="w-4 h-4" />
                                </Button>
                            </HoverCardTrigger>
                            <HoverCardContent className="w-auto text-sm py-2 px-4 bg-white/50 backdrop-blur-sm border-none shadow-none">
                                Save your changes
                            </HoverCardContent>
                        </HoverCard>
                    </div>
                    {(status === "failed" || status === "undeployed" || status === "stopped") && (    
                        <Button className="w-full bg-m-primary-light hover:bg-m-primary-ultralight text-m-white" onClick={handleDeploy}>
                            Deploy Game
                        </Button>
                    )}
                    {status === "building" && (
                        <Button className="w-full bg-m-primary-light hover:bg-m-primary-ultralight text-m-white" disabled={true}>
                            Deploying...
                        </Button>
                    )}
                    {status === "running" && (
                        <Button className="w-full bg-red-400 hover:bg-red-500 text-m-white" onClick={handleUndeploy}>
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
                        <div className="flex flex-col gap-4">
                            {/* Status Card */}
                            <div className="flex gap-6 mt-2">
                                <div className="flex-1 rounded-lg border p-4 bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white border-m-primary-ultralight">
                                    <h2 className="text-lg font-header font-semibold text-m-primary-dark dark:text-m-accent-ultralight pb-2">Status</h2>
                                    <div className="flex items-center gap-2">
                                        <div className={`h-3 w-3 rounded-full ${
                                            status === "running" ? "bg-green-500" :
                                            status === "building" || status === "stopping" ? "bg-yellow-500" :
                                            status === "stopped" || status === "failed" ? "bg-red-500" :
                                            status === "paused" ? "bg-blue-500" :
                                            "bg-gray-500"
                                        }`} />
                                        <span className="capitalize font-header">{status}</span>
                                        { status === "running" && game.deployTime && <span className="font-header tracking-wide ml-auto">for {UnixToHourString(now - game.deployTime.getTime())}</span>}
                                    </div>
                                </div>

                                <div className="flex-1 rounded-lg border p-4 bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white border-m-primary-ultralight">
                                    <h2 className="text-lg font-header font-semibold text-m-primary-dark dark:text-m-accent-ultralight pb-2">Players</h2>
                                    <div className="flex justify-between items-center">
                                        <span className="font-header">Current / Max</span>
                                        <span className="font-medium">{deployment?.players ?? 0}/{deployment?.maxPlayers ?? 0}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Console Output */}
                            <Card className="col-span-2 bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white border-m-primary-ultralight">
                                <CardHeader className="p-4 h-12">
                                    <CardTitle className="flex items-center justify-between">
                                        <span className="text-lg font-header font-semibold text-m-primary-dark dark:text-m-accent-ultralight">Console Output</span>
                                        <Button 
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => logs.refetch()} 
                                            disabled={logs.isLoading}
                                            className={`text-m-black p-0 m-0 hover:bg-transparent dark:text-m-white cursor-pointer ${logs.isLoading && "cursor-not-allowed opacity-50"}`}
                                        >
                                            <RefreshCw className={`w-4 h-4 text-m-primary-dark dark:text-m-accent-ultralight ${logs.isLoading ? 'animate-spin' : ''}`} />
                                        </Button>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-4">
                                    <div className="h-[400px] bg-black/90 rounded-md p-4 font-mono text-sm text-green-400 overflow-y-auto">
                                        <pre>
                                            {logs.data?.map((log, index) => (
                                                <div key={index} className="flex gap-2">
                                                    <span className="text-gray-400 tracking-tighter">{new Date(log.timestamp).toUTCString()} |</span>
                                                    <span>{log.message}</span>
                                                </div>
                                            ))}
                                        </pre>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Costs */}
                            <Card className="col-span-2 bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white border-m-primary-ultralight">
                                <CardHeader>
                                    <CardTitle>Costs</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    { currentDeployment ? (
                                        <div className="flex gap-16 justify-between items-center">
                                            <div className="flex-1 grid grid-cols-3 gap-2">
                                                <h1>{deployment.vcpu} vCPU</h1>
                                                <h1 className="text-right text-m-accent-ultralight">× 3.2797 tokens/hr</h1>
                                                <h1 className="text-right text-m-accent-ultralight">= {(parseFloat(String(deployment.vcpu)) * 3.2797).toFixed(4)} tokens/hr</h1>
                                                <h1>{deployment.gbram} GB RAM</h1>
                                                <h1 className="text-right text-m-accent-ultralight">× 0.3601 tokens/hr</h1>
                                                <h1 className="text-right text-m-accent-ultralight">= {(parseFloat(String(deployment.gbram)) * 0.3601).toFixed(4)} tokens/hr</h1>
                                                <hr className="col-span-3" />
                                                <h1>Total</h1>
                                                <h1 className="col-span-2 text-right text-m-accent-ultralight">= {CalculateTokensPerHour(String(deployment.vcpu), String(deployment.gbram)).toFixed(4)} tokens/hr</h1>
                                            </div>
                                            <div className="flex-1 grid grid-cols-2 gap-2">
                                                <h1>Hours Running</h1>
                                                <h1 className="text-right text-m-accent-ultralight">= {(game.deployTime ? (new Date().getTime() - game.deployTime.getTime()) / 1000 / 60 / 60 : 0).toFixed(2)} hrs</h1>
                                                <h1>Tokens Used</h1>
                                                <h1 className="text-right text-m-accent-ultralight">= {(deployment?.tokensUsed ?? 0).toFixed(2)} tokens</h1>
                                                <hr className="col-span-2" />
                                                <h1>Projected Weekly Cost</h1>
                                                <h1 className="text-right text-m-accent-ultralight">= {(CalculateTokensPerHour(String(deployment.vcpu), String(deployment.gbram)) * 24 * 7).toFixed(2)} tokens/wk</h1>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex justify-between items-center">
                                            <h1>No costs to display yet</h1>
                                        </div>
                                    )}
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
                                                value={state.name}
                                                maxLength={64}
                                                onChange={e => dispatch({ type: 'SET_NAME', payload: e.target.value })} 
                                                className="w-full border-m-primary-ultralight"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">Tagline</label>
                                            <Input 
                                                autoComplete="off"
                                                value={state.tagline}
                                                maxLength={256}
                                                onChange={e => dispatch({ type: 'SET_TAGLINE', payload: e.target.value })} 
                                                className="w-full border-m-primary-ultralight"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">Description</label>
                                            <Textarea 
                                                autoComplete="off"
                                                value={state.description} 
                                                maxLength={4096}
                                                onChange={e => dispatch({ type: 'SET_DESCRIPTION', payload: e.target.value })} 
                                                className="resize-none h-24 w-full border-m-primary-ultralight"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">Tags</label>
                                            <div className="flex flex-wrap gap-2 mb-2">
                                                {state.tags.map((tag) => (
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
                                                    value={state.newTag}
                                                    onChange={(e) => dispatch({ type: 'SET_NEW_TAG', payload: e.target.value })}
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

                                {savedDeployment && (
                                    <Card className="bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white w-full border-m-primary-ultralight">
                                        <CardHeader>
                                            <CardTitle className="flex items-center justify-between">
                                                <h1>Deployment Settings</h1>
                                                <HoverCard>
                                                    <HoverCardTrigger asChild>
                                                        <Link className="text-sm font-normal text-m-primary-ultralight underline underline-offset-4 hover:text-m-primary flex items-center" href={"/deploy/" + game.id}>
                                                            All Settings
                                                            <ArrowUpRight className="w-4 h-4 m-0 p-0" />
                                                        </Link>
                                                    </HoverCardTrigger>
                                                    <HoverCardContent className="w-auto font-normal text-sm py-2 px-4 bg-white/50 backdrop-blur-sm border-none shadow-none">
                                                        To change the region, vCPU, or memory, visit the deployment page.
                                                    </HoverCardContent>
                                                </HoverCard>
                                            </CardTitle>
                                            <CardDescription className="opacity-80">Configure how your game is deployed</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <div className="flex items-center justify-start gap-4">
                                                <label htmlFor="forceSignIn" className="text-sm font-medium">Require Players To Sign In With Multyx</label>
                                                <Checkbox 
                                                    id="forceSignIn"
                                                    checked={state.forceSignIn} 
                                                    onCheckedChange={(checked) => dispatch({ type: 'SET_FORCE_SIGN_IN', payload: checked as boolean })}    
                                                    className="data-[state=checked]:bg-m-primary border-m-primary"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <div className="flex items-center justify-start gap-4">
                                                    <label htmlFor="hasMaxPlayers" className="text-sm font-medium">Maximum Players</label>
                                                    <Checkbox 
                                                        id="hasMaxPlayers"
                                                        checked={state.hasMaxPlayers} 
                                                        onCheckedChange={(checked) => dispatch({ type: 'SET_HAS_MAX_PLAYERS', payload: checked as boolean })}
                                                        className="data-[state=checked]:bg-m-primary border-m-primary"
                                                    />
                                                </div>
                                                <Input 
                                                    type="number"
                                                    value={state.hasMaxPlayers ? state.maxPlayers : 0}
                                                    disabled={!state.hasMaxPlayers}
                                                    onChange={e => {
                                                        let value = parseInt(e.target.value);
                                                        if(isNaN(value)) value = 0;
                                                        e.target.value = value.toString();
                                                        dispatch({ type: 'SET_MAX_PLAYERS', payload: value });
                                                    }}
                                                    className="w-full bg-m-white dark:bg-m-primary-blueshift border-m-primary-ultralight"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <div className="flex items-center justify-start gap-4">
                                                    <label htmlFor="hasTermination" className="text-sm font-medium">Termination Minutes</label>
                                                    <Checkbox 
                                                        id="hasTermination"
                                                        checked={state.hasTermination} 
                                                        onCheckedChange={(checked) => dispatch({ type: 'SET_HAS_TERMINATION', payload: checked as boolean })}
                                                        className="data-[state=checked]:bg-m-primary border-m-primary"
                                                    />
                                                </div>
                                                <Input 
                                                    type="number" 
                                                    value={state.hasTermination ? state.terminationMinutes : 0}
                                                    disabled={!state.hasTermination}
                                                    onChange={e => {
                                                        let value = parseInt(e.target.value);
                                                        if(isNaN(value)) value = 0;
                                                        e.target.value = value.toString();
                                                        dispatch({ type: 'SET_TERMINATION_MINUTES', payload: value });
                                                    }} 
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
