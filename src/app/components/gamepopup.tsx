"use client";

import type { Game } from "~/server/db/schema";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import { CircleAlert, CircleCheck, CircleX, Eye, Code, Settings, Gamepad, MoreVertical, Edit, Trash2, Play, Square, CircleDot, Upload, RefreshCw } from "lucide-react";
import { DateToString } from "~/lib/utils";
import { CirclePause } from "lucide-react";
import Image from "next/image";
import { api } from "~/trpc/react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./ui/hover-card";
import { useRouter } from "next/navigation";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "./ui/dropdown-menu";
import { Input } from "./ui/input";
import { useEffect, useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import ImageUpload from "./imageupload";

const getTagColor = (tag: string) => {
    let hash = 0;
    for (let i = 0; i < tag.length; i++) {
        hash = tag.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 70%, 45%)`;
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
            <div className="relative bg-[url(/gradient_purple.png)] bg-cover bg-center aspect-square shadow-xl hover:shadow-2xl hover:shadow-m-accent/20 dark:shadow-m-white/10 dark:hover:shadow-m-white/20 transition-all duration-300 hover:cursor-pointer flex flex-col overflow-hidden group">
                <Image src={imageUrl ?? "/gradient_purple.png"} alt="Game preview" fill className="object-cover z-10 transition-transform duration-500 group-hover:scale-105" />
                <div className="flex z-20 bg-m-white/90 dark:bg-m-primary-blueshift/90 backdrop-blur-xs px-6 py-4 translate-y-0 transition-transform duration-300">
                    <h1 className="text-lg mr-auto text-m-black dark:text-m-white font-bold truncate pr-2">{game.name}</h1>
                    <HoverCard>
                        <HoverCardTrigger asChild>
                            <div className="flex items-center shrink-0">
                                { game.status == "running" && <p className="text-m-accent"><CircleCheck /></p> }
                                { (game.status == "building" || game.status == "stopping") && <p className="ml-auto text-blue-500"><CircleAlert /></p> }
                                { game.status == "failed" && <p className="ml-auto text-red-500"><CircleAlert /></p> }
                                { game.status == "stopped" && <p className="ml-auto text-red-500"><CircleX /></p> }
                                { game.status == "undeployed" && <p className="ml-auto text-m-grey"><CircleDot /></p> }
                                { game.status == "paused" && <p className="ml-auto text-yellow-500"><CirclePause /></p> }
                            </div>
                        </HoverCardTrigger>
                        <HoverCardContent className="w-auto border-none bg-m-white/90 dark:bg-m-primary-blueshift/90 backdrop-blur-md text-m-black dark:text-m-white shadow-xl">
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

                <div className="mt-auto flex items-center z-20 bg-m-white/90 dark:bg-m-primary-blueshift/90 backdrop-blur-xs px-6 py-4 border-t border-m-black/5 dark:border-m-white/5">
                    <p className="font-header text-m-accent font-medium">{DateToString(game.createdAt)}</p>
                    <Button className="ml-auto w-24 bg-m-accent-ultrashallow font-bold hover:bg-m-accent-shallow text-m-accent-dark dark:text-m-white">View</Button>
                </div>
            </div>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[800px] max-h-[80vh] border-none bg-m-white/50 dark:bg-m-primary-blueshift/50 backdrop-blur-xl text-m-black dark:text-m-white shadow-2xl rounded-2xl">
            <VisuallyHidden asChild>
                <DialogTitle>{game.name}</DialogTitle>
            </VisuallyHidden>

            <div className="flex flex-row gap-6">
                {/* Left side - Main details */}
                <div className="space-y-4 w-80 bg-m-white/20 dark:bg-m-black/20 p-6 rounded-xl">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <h2 className="text-xl font-bold tracking-tight">{game.name}</h2>
                        </div>
                        <p className="text-slate-800 line-clamp-3 text-sm leading-relaxed">{game.tagline}</p>
                    </div>

                    {/* Tags */}
                    {game.tags && game.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {game.tags.map((t) => {
                                const tagStr = (t as unknown as { tag: string }).tag;
                                return (
                                    <span
                                        key={tagStr}
                                        className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white shadow-sm"
                                        style={{ backgroundColor: getTagColor(tagStr) }}
                                    >
                                        {tagStr}
                                    </span>
                                );
                            })}
                        </div>
                    )}
                    
                    {/* Game preview image */}
                    <div id="preview-image" className="relative aspect-square w-full overflow-hidden rounded-lg bg-muted shadow-inner">
                        <Image src={imageUrl ?? "/gradient_purple.png"} alt={game.name} fill className="object-cover" />
                    </div>

                    <div className="flex flex-row gap-2">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-800">Created: {DateToString(game.createdAt)}</p>
                    </div>
                </div>

                {/* Right side - Minor details */}
                <div className="flex-1 h-full flex flex-col gap-6 pt-6">
                    {/* Status indicator */}
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-m-primary-ultralight/5 dark:bg-m-white/5">
                        {game.status == "running" && <CircleCheck className="text-m-accent" />}
                        { (game.status == "building" || game.status == "stopping") && <CircleAlert className="text-blue-500" />}
                        {game.status == "failed" && <CircleAlert className="text-red-500" />}
                        {game.status == "stopped" && <CircleX className="text-red-500" />}
                        {game.status == "undeployed" && <CircleDot className="text-m-grey" />}
                        {game.status == "paused" && <CirclePause className="text-yellow-500" />}
                        <span className="font-medium capitalize text-lg">{game.status}</span>
                    </div>

                    {/* Player count */}
                    <div className="space-y-2 p-3 rounded-lg bg-m-primary-ultralight/5 dark:bg-m-white/5">
                        <h3 className="font-medium text-sm uppercase tracking-wider text-slate-800">Players</h3>
                        <p className="text-2xl font-bold">{deployment?.players ?? 0}{(deployment?.maxPlayers ?? 0) != 0 ? " / " + (deployment?.maxPlayers ?? 0) : ""} <span className="text-base font-normal text-slate-800">online</span></p>
                    </div>
                    
                    {/* Action buttons */}
                    <div className="mt-auto flex justify-end gap-3">
                        <Button variant="outline" className="font-bold border-m-primary/20 hover:bg-m-primary/10" onClick={() => router.push("/game/" + game.id)}>
                            <Eye className="h-4 w-4 mr-2" /> View
                        </Button>
                        { game.status == "running" && <Button className="bg-m-accent hover:bg-m-accent-dark font-bold text-white shadow-lg hover:shadow-m-accent/20 transition-all duration-300" onClick={() => router.push("/play/" + game.id)}>
                            <Gamepad className="h-4 w-4 mr-2" /> Play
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
            void refetchStatus();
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
            void refetchStatus();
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
            void refetchDeployment();
        }
    }, [status, refetchDeployment]);

    useEffect(() => {
        void refetchImageUrl();
    }, [isImageUploadOpen, refetchImageUrl]);

    return <Dialog>
        <DialogTrigger asChild>
            <div className="relative bg-[url(/gradient_purple.png)] bg-cover bg-center aspect-square shadow-xl hover:shadow-2xl hover:shadow-m-accent/20 dark:shadow-m-white/10 dark:hover:shadow-m-white/20 transition-all duration-300 hover:cursor-pointer flex flex-col overflow-hidden group roudned-lg">
                <Image src={imageUrl ?? "/gradient_purple.png"} alt="Game preview" fill className="object-cover z-10 transition-transform duration-500 group-hover:scale-105" />
                <div className="flex z-20 bg-m-white/90 dark:bg-m-primary-blueshift/90 backdrop-blur-xs px-6 py-4 translate-y-0 transition-transform duration-300">
                    <h1 className="text-lg mr-auto text-m-black dark:text-m-white font-bold truncate pr-2">{name}</h1>
                    <HoverCard>
                        <HoverCardTrigger asChild>
                            <div className="flex items-center shrink-0">
                                { status == "running" && <p className="text-m-accent"><CircleCheck /></p> }
                                { (status == "building" || status == "stopping") && <p className="ml-auto text-blue-500"><CircleAlert /></p> }
                                { status == "failed" && <p className="ml-auto text-red-500"><CircleAlert /></p> }
                                { status == "stopped" && <p className="ml-auto text-red-500"><CircleX /></p> }
                                { status == "undeployed" && <p className="ml-auto text-m-grey"><CircleDot /></p> }
                                { status == "paused" && <p className="ml-auto text-yellow-500"><CirclePause /></p> }
                            </div>
                        </HoverCardTrigger>
                        <HoverCardContent className="w-auto border-none bg-m-white/90 dark:bg-m-primary-blueshift/90 backdrop-blur-md text-m-black dark:text-m-white shadow-xl">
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

                <div className="mt-auto flex items-center z-20 bg-m-white/90 dark:bg-m-primary-blueshift/90 backdrop-blur-xs px-6 py-4 border-t border-m-black/5 dark:border-m-white/5">
                    <p className="font-header text-m-accent font-medium">{DateToString(game.createdAt)}</p>
                    <Button className="ml-auto w-24 bg-m-accent-ultrashallow font-bold hover:bg-m-accent-shallow text-m-accent-dark dark:text-m-white">View</Button>
                </div>
            </div>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[800px] max-h-[80vh] border-none bg-m-white/50 dark:bg-m-primary-blueshift/50 backdrop-blur-xl text-m-black dark:text-m-white shadow-2xl rounded-2xl">
            <VisuallyHidden asChild>
                <DialogTitle>{name}</DialogTitle>
            </VisuallyHidden>
            {isImageUploadOpen && <ImageUpload gameId={game.id} isOpen={isImageUploadOpen} setIsOpen={setIsImageUploadOpen} />}

            <div className="flex flex-row gap-6">
                {/* Left side - Main details */}
                <div className="space-y-4 w-80 bg-m-white/20 dark:bg-m-black/20 p-6 rounded-xl">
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
                                        className="text-xl font-bold tracking-wide font-header border-b border-x-0 border-t-0 border-m-accent rounded-none px-0 py-1 h-auto focus-visible:ring-0 bg-transparent"
                                        autoFocus
                                    />
                                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-green-500 hover:text-green-600 hover:bg-green-500/10" onClick={handleRename} disabled={updateGameMutation.isPending}>
                                        <CircleCheck className="h-4 w-4" />
                                    </Button>
                                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-500/10" onClick={() => {
                                        setIsRenaming(false);
                                    }}>
                                        <CircleX className="h-4 w-4" />
                                    </Button>
                                </div>
                            ) : (
                                <h2 className="text-xl font-bold tracking-tight">{name}</h2>
                            )}
                            {!isRenaming && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-m-primary/10" onClick={() => router.push("/game/" + game.id + "/settings")}>
                                    <Settings className="h-4 w-4" />
                                </Button>
                            )}
                            {!isRenaming && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="ml-auto h-8 w-8 hover:bg-m-primary/10">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="start" className="border-none bg-m-white/90 dark:bg-m-primary-blueshift/90 backdrop-blur-md text-m-black dark:text-m-white shadow-xl">
                                        <DropdownMenuItem className="cursor-pointer hover:bg-m-primary-ultralight/50 focus:bg-m-primary-ultralight/50" onClick={() => setIsRenaming(true)}>
                                            <Edit className="h-4 w-4 mr-2" />
                                            Rename
                                        </DropdownMenuItem>
                                        <DropdownMenuItem className="cursor-pointer hover:bg-m-primary-ultralight/50 focus:bg-m-primary-ultralight/50" onClick={handleDeployTerminate}>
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
                                            <DropdownMenuItem className="cursor-pointer hover:bg-m-primary-ultralight/50 focus:bg-m-primary-ultralight/50" onClick={() => deployMutation.mutate({ gameId: game.id })}>
                                                <RefreshCw className="h-4 w-4 mr-2" />
                                                Redeploy
                                            </DropdownMenuItem>
                                        )}
                                        <DropdownMenuSeparator className="bg-m-black/10 dark:bg-m-white/10"/>
                                        <DropdownMenuItem className="cursor-pointer hover:bg-red-500/10 text-red-600 focus:text-red-600 focus:bg-red-500/10" onClick={handleDelete}>
                                            <Trash2 className="h-4 w-4 mr-2" />
                                            Delete
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>
                        <p className="text-slate-800 line-clamp-3 text-sm leading-relaxed">{game.tagline}</p>
                    </div>

                    {/* Tags */}
                    {game.tags && game.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {game.tags.map((t) => {
                                const tagStr = (t as unknown as { tag: string }).tag;
                                return (
                                    <span
                                        key={tagStr}
                                        className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white shadow-sm"
                                        style={{ backgroundColor: getTagColor(tagStr) }}
                                    >
                                        {tagStr}
                                    </span>
                                );
                            })}
                        </div>
                    )}
                    
                    {/* Game preview image */}
                    <div id="preview-image" className="relative aspect-square w-full overflow-hidden rounded-lg bg-muted shadow-inner group">
                        <Image src={imageUrl ?? "/gradient_purple.png"} alt={name} fill className="object-cover transition-transform duration-500 group-hover:scale-105" />
                        
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />
                        <Button className="absolute bottom-2 right-2 z-20 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 bg-black/50 hover:bg-black/70 backdrop-blur-md border border-white/10" variant="ghost" size="icon" onClick={() => setIsImageUploadOpen(true)}>
                            <Upload className="text-white h-4 w-4" />
                        </Button>
                    </div>

                    <div className="flex flex-row gap-2">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-800">Created: {DateToString(game.createdAt)}</p>
                    </div>
                </div>

                {/* Right side - Minor details */}
                <div className="flex-1 h-full flex flex-col gap-6 pt-6">
                    {/* Status indicator */}
                    <div className="flex items-center gap-3 p-3 rounded-lg">
                        {status == "running" && <CircleCheck className="text-m-accent" />}
                        { (status == "building" || status == "stopping") && <CircleAlert className="text-blue-500" />}
                        {status == "failed" && <CircleAlert className="text-red-500" />}
                        {status == "stopped" && <CircleX className="text-red-500" />}
                        {status == "undeployed" && <CircleDot className="text-m-grey" />}
                        {status == "paused" && <CirclePause className="text-yellow-500" />}
                        <span className="font-medium capitalize text-lg">{status}</span>
                    </div>

                    {/* Player count */}
                    <div className="space-y-2 p-3 rounded-lg">
                        <h3 className="font-medium text-sm uppercase tracking-wider text-slate-800">Players</h3>
                        <p className="text-2xl font-bold">{deployment?.players ?? 0}{(deployment?.maxPlayers ?? 0) != 0 ? " / " + (deployment?.maxPlayers ?? 0) : ""} <span className="text-base font-normal text-slate-800">online</span></p>
                    </div>

                    {/* Deployment settings (for owners) */}
                    {status == "running" && deployment && (
                        <div className="space-y-2 p-3 rounded-lg bg-m-primary-ultralight/5 dark:bg-m-white/5">
                            <h3 className="font-medium text-sm uppercase tracking-wider text-slate-800 mb-3">Deployment Specs</h3>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-slate-800 text-xs uppercase tracking-wider">Termination</p>
                                    <p className="font-medium">{deployment.terminationMinutes == 0 ? "Always On" : deployment.terminationMinutes + " min inactivity"}</p>
                                </div>
                                <div>
                                    <p className="text-slate-800 text-xs uppercase tracking-wider">Access</p>
                                    <p className="font-medium">{deployment.forceSignIn ? "Signed In Only" : "Public"}</p>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {/* Action buttons */}
                    <div className="mt-auto flex justify-end gap-3">
                        <Button className="mr-auto font-bold border border-m-accent/20 bg-m-accent/10 text-m-accent hover:bg-m-accent/20 hover:border-m-accent/40 transition-all duration-300" onClick={() => router.push("/edit/" + game.id)}>
                            <Code className="h-4 w-4 mr-2" /> Code
                        </Button>
                        <Button className="font-bold border border-m-primary-light/20 bg-m-primary/10 hover:bg-m-primary/20 hover:border-m-primary/40 transition-all duration-300 text-m-primary-ultralight" onClick={() => router.push("/game/" + game.id)}>
                            <Eye className="h-4 w-4 mr-2" /> View
                        </Button>
                        { status == "running" && <Button className="bg-m-accent hover:bg-m-accent-dark font-bold text-white shadow-lg hover:shadow-m-accent/20 transition-all duration-300" onClick={() => router.push("/play/" + game.id)}>
                            <Gamepad className="h-4 w-4 mr-2" /> Play
                        </Button> }
                    </div>
                </div>
            </div>
        </DialogContent>
    </Dialog>;
}