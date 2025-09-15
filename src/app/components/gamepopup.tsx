"use client";

import type { Game } from "~/server/db/schema";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import { Braces, CircleAlert, CircleCheck, CircleX, Eye, Code, FileText, Settings, Gamepad, MoreVertical, Edit, Trash2, Play, Square, CircleDot, Upload, RefreshCw } from "lucide-react";
import { DateToString } from "~/lib/utils";
import { CirclePause } from "lucide-react";
import { api } from "~/trpc/react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./ui/hover-card";
import { Css3Plain, Html5Plain, JavascriptOriginal, TypescriptPlain } from "devicons-react";
import { useRouter } from "next/navigation";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "./ui/dropdown-menu";
import { Input } from "./ui/input";
import { useEffect, useState } from "react";
import { useToast } from "./hooks/use-toast";
import ImageUpload from "./imageupload";

const FileIcon = (props: { extension: string, className?: string }) => {
    if(props.extension == 'js') return <JavascriptOriginal className={props.className} />
    if(props.extension == 'css') return <Css3Plain className={props.className} />
    if(props.extension == 'html') return <Html5Plain className={props.className} />
    if(props.extension == 'ts') return <TypescriptPlain className={props.className} />
    if(props.extension == 'json') return <Braces className={props.className} />
    return <FileText className={props.className} />
};

export default function GamePopup({ game, owner }: { game: Game, owner: boolean }) {
    return owner ? <OwnerGamePopup game={game} /> : <PlayerGamePopup game={game} />;
}

export function PlayerGamePopup({ game }: { game: Game }) {
    const router = useRouter();
    const { data: deployment } = api.deploy.getRunningDeployment.useQuery({ gameId: game.id });
    const { data: imageUrl } = api.game.getPresignedImageGetUrl.useQuery({ gameId: game.id });

    return <Dialog>
        <DialogTrigger asChild>
            <div className="relative bg-[url(/gradient_purple.png)] bg-cover bg-fixed bg-center aspect-square shadow-xl hover:shadow-xl shadow-m-black/50 dark:shadow-m-white/20 dark:hover:shadow-m-white/50 transition-all duration-300 hover:cursor-pointer flex flex-col">
                <img src={imageUrl ?? "/gradient_purple.png"} className="absolute inset-0 w-full h-full object-cover z-10" />
                <div className="flex z-20 bg-m-white dark:bg-m-primary-blueshift px-6 py-4">
                    <h1 className="text-lg mr-auto text-m-black dark:text-m-white">{game.name}</h1>
                    <HoverCard>
                        <HoverCardTrigger asChild>
                            <div className="flex items-center">
                                { game.status == "running" && <p className="text-m-accent"><CircleCheck /></p> }
                                { (game.status == "building" || game.status == "stopping") && <p className="ml-auto text-blue-500"><CircleAlert /></p> }
                                { game.status == "failed" && <p className="ml-auto text-red-500"><CircleAlert /></p> }
                                { game.status == "stopped" && <p className="ml-auto text-red-500"><CircleX /></p> }
                                { game.status == "undeployed" && <p className="ml-auto text-m-grey"><CircleDot /></p> }
                                { game.status == "paused" && <p className="ml-auto text-yellow-500"><CirclePause /></p> }
                            </div>
                        </HoverCardTrigger>
                        <HoverCardContent className="w-auto">
                            { game.status == "running" && <p className="text-nowrap text-sm">This game is up and running</p> }
                            { game.status == "building" && <p className="text-nowrap text-sm">This game is currently being built</p> }
                            { game.status == "stopping" && <p className="text-nowrap text-sm">This game is currently being stopped</p> }
                            { game.status == "failed" && <p className="text-nowrap text-sm">This game crashed or failed to deploy</p> }
                            { game.status == "stopped" && <p className="text-nowrap text-sm">This game was stopped due to inactivity or insufficient deploy tokens</p> }
                            { game.status == "undeployed" && <p className="text-nowrap text-sm">This game is not currently running</p> }
                            { game.status == "paused" && <p className="text-nowrap text-sm">This game is paused</p> }
                        </HoverCardContent>
                    </HoverCard>
                </div>

                <div className="mt-auto flex items-center z-20 bg-m-white dark:bg-m-primary-blueshift px-6 py-4">
                    <p className="font-header text-m-accent font-medium">{DateToString(game.createdAt)}</p>
                    <Button className="ml-auto w-24 bg-m-accent-ultrashallow font-bold">View</Button>
                </div>
            </div>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[800px] max-h-[80vh] bg-m-white dark:bg-m-primary-blueshift border-slate-400 text-m-black dark:text-m-white">
            <VisuallyHidden asChild>
                <DialogTitle>{game.name}</DialogTitle>
            </VisuallyHidden>

            <div className="flex flex-row gap-6">
                {/* Left side - Main details */}
                <div className="space-y-4 w-80 bg-m-primary-ultralight/10 p-6 rounded-md">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <h2 className="text-xl font-bold">{game.name}</h2>
                        </div>
                        <p className="text-muted-foreground line-clamp-3">{game.tagline}</p>
                    </div>
                    
                    {/* Game preview image */}
                    <div id="preview-image" className="relative aspect-square w-full overflow-hidden rounded-lg bg-muted">
                        <img src={imageUrl ?? "/gradient_purple.png"} alt={game.name} className="absolute inset-0 w-full h-full object-cover" />
                    </div>

                    <div className="flex flex-row gap-2">
                        <p className="text-sm text-muted-foreground">Created: {DateToString(game.createdAt)}</p>
                    </div>
                </div>

                {/* Right side - Minor details */}
                <div className="flex-1 h-full flex flex-col gap-6 pt-6">
                    {/* Status indicator */}
                    <div className="flex items-center gap-2">
                        {game.status == "running" && <CircleCheck className="text-m-accent" />}
                        { (game.status == "building" || game.status == "stopping") && <CircleAlert className="text-blue-500" />}
                        {game.status == "failed" && <CircleAlert className="text-red-500" />}
                        {game.status == "stopped" && <CircleX className="text-red-500" />}
                        {game.status == "undeployed" && <CircleDot className="text-m-grey" />}
                        {game.status == "paused" && <CirclePause className="text-yellow-500" />}
                        <span className="font-medium capitalize">{game.status}</span>
                    </div>

                    {/* Player count */}
                    <div className="space-y-1">
                        <h3 className="font-medium">Players</h3>
                        <p>{deployment?.players ?? 0}{(deployment?.maxPlayers ?? 0) != 0 ? " / " + (deployment?.maxPlayers ?? 0) : ""} online</p>
                    </div>
                    
                    {/* Action buttons */}
                    <div className="mt-auto flex justify-end gap-2">
                        <Button className="bg-m-primary-dark font-bold hover:bg-m-primary-black transition-all duration-300" onClick={() => router.push("/game/" + game.id)}>
                            <Eye className="h-4 w-4" /> View
                        </Button>
                        { game.status == "running" && <Button className="bg-m-primary-ultradark font-bold hover:bg-m-primary-black transition-all duration-300" onClick={() => router.push("/play/" + game.id)}>
                            <Gamepad className="h-4 w-4" /> Play
                        </Button> }
                    </div>
                </div>
            </div>
        </DialogContent>
    </Dialog>;
}

export function OwnerGamePopup({ game }: { game: Game }) {
    const router = useRouter();
    const { toast } = useToast();

    const { data: deployment, refetch: refetchDeployment } = api.deploy.getRunningDeployment.useQuery({ gameId: game.id });
    const { data: savedDeployment } = api.deploy.getSavedDeployment.useQuery({ gameId: game.id });
    const { data: imageUrl, refetch: refetchImageUrl } = api.game.getPresignedImageGetUrl.useQuery({ gameId: game.id });

    const { data: status, refetch: refetchStatus } = api.game.getStatus.useQuery(
        { gameId: game.id },
        {
            refetchInterval: (data) => {
                const status = data.state.data;
                if (status === "building" || status === "stopping") return 1000; // Poll faster when building
                if (status === "running") return 10000; // Normal polling when running
                if (status === "stopped" || status === "undeployed" || status === "failed" || status === "paused") return false; // Stop polling when stopped
                return 10000; // Use state value as fallback
            }
        }
    );
    
    const [isRenaming, setIsRenaming] = useState(false);
    const [name, setName] = useState(game.name);
    const [isImageUploadOpen, setIsImageUploadOpen] = useState(false);

    const updateGameMutation = api.game.update.useMutation();
    const deleteGameMutation = api.game.delete.useMutation();

    const deployMutation = api.deploy.deploy.useMutation({
        onSuccess: () => {
            refetchStatus();
            toast({
                title: "Success!",
                description: "The game has successfully initiated deployment",
                className: "bg-green-300",
                duration: 3000
            });
        }
    });
    
    const terminateMutation = api.deploy.terminate.useMutation({
        onSuccess: () => {
            refetchStatus();
            toast({
                title: "Success!",
                description: "The game has successfully initiated termination",
                className: "bg-green-300",
                duration: 3000
            });
        }
    });
    
    const handleRename = () => {
        if (name.trim() && name !== game.name) {
            updateGameMutation.mutate({
                gameId: game.id,
                name: name.trim()
            });
            toast({
                title: "Success!",
                description: "The game has successfully been renamed to " + name.trim(),
                className: "bg-green-300",
                duration: 3000
            });
            
            setName(name.trim());
        }

        setIsRenaming(false);
    };
    
    const handleDeployTerminate = () => {
        if (status === "running") {
            // Terminate if running
            terminateMutation.mutate({ gameId: game.id });
        } else {
            // Check if there are saved deployment settings
            if (savedDeployment) {
                // Auto-deploy with saved settings
                deployMutation.mutate({ gameId: game.id });
            } else {
                // Redirect to deploy page to configure settings
                router.push(`/deploy/${game.id}`);
            }
        }
    };
    
    const handleDelete = () => {
        if (confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
            deleteGameMutation.mutate({ gameId: game.id });
            toast({
                title: "Success!",
                description: "The game has successfully been deleted",
                className: "bg-green-300",
                duration: 3000
            });
        }
    };

    useEffect(() => {
        if(status == "running") {
            refetchDeployment();
        }
    }, [status]);

    useEffect(() => {
        refetchImageUrl();
    }, [isImageUploadOpen]);

    // Wait for the game to be stopped, failed, or undeployed before redeploying
    const [redeploying, setRedeploying] = useState(false);
    useEffect(() => {
        if(!redeploying) return;
        if(status != "stopped" && status != "failed" && status != "undeployed") return;

        setRedeploying(false);
        deployMutation.mutateAsync({ gameId: game.id }).then(() => {
            toast({
                title: "Success!",
                description: "Your game is being deployed",
                duration: 3000,
                className: "bg-green-300",
            });
        });
    }, [status, redeploying]);

    return <Dialog>
        <DialogTrigger asChild>
            <div className="relative bg-[url(/gradient_purple.png)] bg-cover bg-fixed bg-center aspect-square shadow-xl hover:shadow-xl shadow-m-black/50 dark:shadow-m-white/20 dark:hover:shadow-m-white/50 transition-all duration-300 hover:cursor-pointer flex flex-col">
                <img src={imageUrl ?? "/gradient_purple.png"} className="absolute inset-0 w-full h-full object-cover z-10" />
                <div className="flex z-20 bg-m-white dark:bg-m-primary-blueshift px-6 py-4">
                    <h1 className="text-lg mr-auto text-m-black dark:text-m-white">{name}</h1>
                    <HoverCard>
                        <HoverCardTrigger asChild>
                            <div className="flex items-center">
                                { status == "running" && <p className="text-m-accent"><CircleCheck /></p> }
                                { (status == "building" || status == "stopping") && <p className="ml-auto text-blue-500"><CircleAlert /></p> }
                                { status == "failed" && <p className="ml-auto text-red-500"><CircleAlert /></p> }
                                { status == "stopped" && <p className="ml-auto text-red-500"><CircleX /></p> }
                                { status == "undeployed" && <p className="ml-auto text-m-grey"><CircleDot /></p> }
                                { status == "paused" && <p className="ml-auto text-yellow-500"><CirclePause /></p> }
                            </div>
                        </HoverCardTrigger>
                        <HoverCardContent className="w-auto">
                            { status == "running" && <p className="text-nowrap text-sm">This game is up and running</p> }
                            { status == "building" && <p className="text-nowrap text-sm">This game is currently being built</p> }
                            { status == "stopping" && <p className="text-nowrap text-sm">This game is currently being stopped</p> }
                            { status == "failed" && <p className="text-nowrap text-sm">This game crashed or failed to deploy</p> }
                            { status == "stopped" && <p className="text-nowrap text-sm">This game was stopped due to inactivity or insufficient deploy tokens</p> }
                            { status == "undeployed" && <p className="text-nowrap text-sm">This game is not currently running</p> }
                            { status == "paused" && <p className="text-nowrap text-sm">This game is paused</p> }
                        </HoverCardContent>
                    </HoverCard>
                </div>

                <div className="mt-auto flex items-center z-20 bg-m-white dark:bg-m-primary-blueshift px-6 py-4">
                    <p className="font-header text-m-accent font-medium">{DateToString(game.createdAt)}</p>
                    <Button className="ml-auto w-24 bg-m-accent-ultrashallow font-bold">View</Button>
                </div>
            </div>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[800px] max-h-[80vh] bg-m-white dark:bg-m-primary-blueshift border-slate-400 text-m-black dark:text-m-white">
            <VisuallyHidden asChild>
                <DialogTitle>{name}</DialogTitle>
            </VisuallyHidden>
            {isImageUploadOpen && <ImageUpload gameId={game.id} isOpen={isImageUploadOpen} setIsOpen={setIsImageUploadOpen} />}

            <div className="flex flex-row gap-6">
                {/* Left side - Main details */}
                <div className="space-y-4 w-80 bg-m-primary-ultralight/10 p-6 rounded-md">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            {isRenaming ? (
                                <div className="flex items-center gap-2 flex-1">
                                    <Input
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") handleRename();
                                            if (e.key === "Escape") {
                                                setIsRenaming(false);
                                            }
                                        }}
                                        className="text-3xl font-bold tracking-wide font-header border-m-grey dark:border-m-black px-4 py-2 h-auto focus-visible:ring-0"
                                        autoFocus
                                    />
                                    <Button size="sm" onClick={handleRename} disabled={updateGameMutation.isPending}>
                                        Save
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={() => {
                                        setIsRenaming(false);
                                    }}>
                                        Cancel
                                    </Button>
                                </div>
                            ) : (
                                <h2 className="text-xl font-bold">{name}</h2>
                            )}
                            {!isRenaming && (
                                <Button variant="ghost" size="icon" onClick={() => router.push("/game/" + game.id + "/settings")}>
                                    <Settings className="h-4 w-4" />
                                </Button>
                            )}
                            {!isRenaming && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="ml-auto">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="start" className="dark:bg-m-primary-blueshift dark:text-m-white dark:border-m-black">
                                        <DropdownMenuItem className="cursor-pointer hover:bg-m-primary-ultralight/50" onClick={() => setIsRenaming(true)}>
                                            <Edit className="h-4 w-4 mr-2" />
                                            Rename
                                        </DropdownMenuItem>
                                        <DropdownMenuItem className="cursor-pointer hover:bg-m-primary-ultralight/50" onClick={handleDeployTerminate}>
                                            {status === "running" ? (
                                                <>
                                                    <Square className="h-4 w-4 mr-2" />
                                                    Terminate
                                                </>
                                            ) : (
                                                <>
                                                    <Play className="h-4 w-4 mr-2" />
                                                    Deploy
                                                </>
                                            )}
                                        </DropdownMenuItem>
                                        { status === "running" && (
                                            <DropdownMenuItem className="cursor-pointer hover:bg-m-primary-ultralight/50" onClick={() => setRedeploying(true)}>
                                                <RefreshCw className="h-4 w-4 mr-2" />
                                                Redeploy
                                            </DropdownMenuItem>
                                        )}
                                        <DropdownMenuSeparator className="bg-m-primary-ultralight/50"/>
                                        <DropdownMenuItem className="cursor-pointer hover:bg-red-500 hover:text-white text-red-600 focus:text-red-600" onClick={handleDelete}>
                                            <Trash2 className="h-4 w-4 mr-2" />
                                            Delete
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>
                        <p className="text-muted-foreground line-clamp-3">{game.tagline}</p>
                    </div>
                    
                    {/* Game preview image */}
                    <div id="preview-image" className="relative aspect-square w-full overflow-hidden rounded-lg bg-muted group">
                        <img src={imageUrl ?? "/gradient_purple.png"} alt={name} className="absolute inset-0 w-full h-full object-cover" />
                        
                        <Button className="absolute bottom-2 right-2 z-20 group-hover:opacity-100 opacity-0 transition-all duration-300 bg-gray-500/20 backdrop-blur-md" variant="ghost" size="icon" onClick={() => setIsImageUploadOpen(true)}>
                            <Upload />
                        </Button>
                    </div>

                    <div className="flex flex-row gap-2">
                        <p className="text-sm text-muted-foreground">Created: {DateToString(game.createdAt)}</p>
                    </div>
                </div>

                {/* Right side - Minor details */}
                <div className="flex-1 h-full flex flex-col gap-6 pt-6">
                    {/* Status indicator */}
                    <div className="flex items-center gap-2">
                        {status == "running" && <CircleCheck className="text-m-accent" />}
                        { (status == "building" || status == "stopping") && <CircleAlert className="text-blue-500" />}
                        {status == "failed" && <CircleAlert className="text-red-500" />}
                        {status == "stopped" && <CircleX className="text-red-500" />}
                        {status == "undeployed" && <CircleDot className="text-m-grey" />}
                        {status == "paused" && <CirclePause className="text-yellow-500" />}
                        <span className="font-medium capitalize">{status}</span>
                    </div>

                    {/* Player count */}
                    <div className="space-y-1">
                        <h3 className="font-medium">Players</h3>
                        <p>{deployment?.players ?? 0}{(deployment?.maxPlayers ?? 0) != 0 ? " / " + (deployment?.maxPlayers ?? 0) : ""} online</p>
                    </div>

                    {/* Deployment settings (for owners) */}
                    {status == "running" && deployment && (
                        <div className="space-y-2">
                            <h3 className="font-medium">Deployment Settings</h3>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                    <p className="text-muted-foreground">vCPUs</p>
                                    <p>{deployment.vcpu} vCPU{deployment.vcpu == "1" ? "" : "s"}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Memory</p>
                                    <p>{deployment.gbram} GB{deployment.gbram == "1" ? "" : "s"}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Termination</p>
                                    <p>{deployment.terminationMinutes == 0 ? "Always On" : deployment.terminationMinutes + " min inactivity"}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Access</p>
                                    <p>{deployment.forceSignIn ? "Signed In Only" : "Public"}</p>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {/* Action buttons */}
                    <div className="mt-auto flex justify-end gap-2">
                        <Button className="mr-auto bg-m-accent-ultrashallow font-bold hover:bg-m-accent-shallow transition-all duration-300" onClick={() => router.push("/edit/" + game.id)}>
                            <Code className="h-4 w-4" /> Code
                        </Button>
                        <Button className="bg-m-primary-dark font-bold hover:bg-m-primary-black transition-all duration-300" onClick={() => router.push("/game/" + game.id)}>
                            <Eye className="h-4 w-4" /> View
                        </Button>
                        { status == "running" && <Button className="bg-m-primary-ultradark font-bold hover:bg-m-primary-black transition-all duration-300" onClick={() => router.push("/play/" + game.id)}>
                            <Gamepad className="h-4 w-4" /> Play
                        </Button> }
                    </div>
                </div>
            </div>
        </DialogContent>
    </Dialog>;
}