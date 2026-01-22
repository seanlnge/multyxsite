"use client";

import type { Game } from "~/server/db/schema";
import Link from "next/link";
import { Button } from "~/app/components/ui/button";
import { Settings, Share2, Clock, Info, Copy, Instagram, Facebook, Twitter, Mail } from "lucide-react";
import { TimeToString } from "~/lib/utils";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "~/app/components/ui/card";
import { Badge } from "~/app/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "~/app/components/ui/tooltip";
import { api } from "~/trpc/react";
import { useState } from "react";
import Image from "next/image";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { Input } from "~/app/components/ui/input";
import { useToast } from "~/app/components/hooks/use-toast";

export function GamePage({ game, owner, shareUrl }: { game: Game; owner: boolean; shareUrl: string }) {
    const router = useRouter();
    const { data: imageUrl } = api.game.getPresignedImageGetUrl.useQuery({ gameId: game.id });
    const [showFullDescription, setShowFullDescription] = useState(false);
    const { toast } = useToast();

    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedTitle = encodeURIComponent(game.name);
    const shareLinks = [
        { label: "Instagram", href: `https://www.instagram.com/?url=${encodedUrl}`, icon: Instagram },
        { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, icon: Facebook },
        { label: "Twitter", href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`, icon: Twitter },
        { label: "Email", href: `mailto:?subject=${encodedTitle}&body=${encodedUrl}`, icon: Mail }
    ];

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <div className="relative bg-[url(/gradient_purple.png)] bg-fixed bg-cover bg-center h-[60vh] w-full">
                <div className="absolute inset-0 bg-m-primary opacity-40" />
                <div className="relative h-full flex flex-col">
                    {owner ? (
                        <div className="p-4 ml-auto flex gap-2">
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button variant="ghost" size="icon" className="text-m-white hover:text-m-accent-light" onClick={() => router.push("/game/" + game.id + "/settings")}>
                                            <Settings className="size-6" />
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Game Settings</TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        </div>
                    ) : (
                        <div className="p-4 ml-auto flex gap-2">
                            <Button variant="ghost" size="icon" className="text-m-white hover:text-m-accent-light" onClick={() => router.push("/game/" + game.id + "/")}>
                                <Info className="size-6" />
                            </Button>
                        </div>
                    )}
                    
                    <div className="flex-1 flex flex-row gap-10 h-[calc(60vh-120px)]">
                        <div className="ml-16 mr-4">
                            <Image src={imageUrl ?? "/gradient_purple.png"} alt={game.name} width={300} height={300} className="rounded-lg w-full h-full aspect-square object-cover" />
                        </div>
                        <div className="flex-1 flex flex-col gap-6 pr-6 md:pr-12 justify-center">
                            <div className="flex items-center gap-4">
                                <div>
                                    <h1 className="text-5xl font-bold text-m-black">
                                        {game.name}
                                    </h1>
                                    <Link href={"/profile/" + (encodeURIComponent(game.creator?.displayName ?? "0"))} className="text-m-accent-ultralight font-medium hover:text-m-accent-light transition-colors">
                                        by {game.creator?.displayName ?? "anon"}
                                    </Link>
                                </div>
                            </div>
                            <p className="text-m-black opacity-80 max-w-2xl line-clamp-2 leading-loose">{game.tagline}</p>
                            <div className="flex gap-4 items-center">
                                {game?.status === "running" && (
                                    <Link href={"/play/" + game.id}>
                                    <Button className="w-48 bg-m-accent-light hover:bg-m-accent-ultralight text-m-black px-8 py-6 text-lg">
                                        Play Now
                                    </Button>
                                </Link>
                                )}
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" className="text-m-black text-lg px-8 py-6 border-white/50 hover:bg-m-white">
                                            <Share2 className="mr-2" /> Share
                                        </Button>
                                    </PopoverTrigger>
                                <PopoverContent className="w-80 dark:border-m-white/10 dark:bg-m-primary-blueshift dark:text-m-white">
                                        <div className="flex flex-col gap-4">
                                            <div>
                                            <p className="text-sm font-semibold text-m-black dark:text-m-white">Share this game</p>
                                            <p className="text-xs text-m-grey dark:text-m-white/70">Copy the link or share on a platform.</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                            <Input
                                                readOnly
                                                value={shareUrl}
                                                className="text-xs dark:border-m-white/10 dark:bg-m-primary-blueshift dark:text-m-white"
                                            />
                                                <Button
                                                    size="icon"
                                                    variant="outline"
                                                className="dark:border-m-white/20 dark:bg-m-primary-blueshift dark:text-m-white hover:dark:bg-m-white/10"
                                                    onClick={async () => {
                                                        try {
                                                            await navigator.clipboard.writeText(shareUrl);
                                                            toast({
                                                                title: "Link copied",
                                                                description: "The game link is ready to share."
                                                            });
                                                        } catch {
                                                            toast({
                                                                title: "Copy failed",
                                                                description: "Please copy the link manually.",
                                                                variant: "destructive"
                                                            });
                                                        }
                                                    }}
                                                >
                                                    <Copy className="h-4 w-4" />
                                                </Button>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                {shareLinks.map((shareLink) => (
                                                    <a
                                                        key={shareLink.label}
                                                        href={shareLink.href}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-sm font-medium text-m-black transition-colors hover:bg-m-primary-ultralight dark:border-m-white/10 dark:bg-m-primary-blueshift dark:text-m-white hover:dark:bg-m-white/10"
                                                    >
                                                        <shareLink.icon className="mr-2 h-4 w-4" />
                                                        {shareLink.label}
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="container mx-auto px-14 py-20 dark:bg-m-primary-blueshift dark:text-m-white">
                {/* Description Box */}
                <div className="flex flex-col gap-4">
                    <h1 className="text-xl font-bold">Description</h1>
                    <div className="space-y-4">
                        <p className={`dark:text-m-white/80 text-m-black/80 ${!showFullDescription ? 'line-clamp-2' : ''}`}>{game.description}</p>
                        {game.description && (
                            <Button 
                                variant="ghost"
                                onClick={() => setShowFullDescription(!showFullDescription)}
                                className="text-m-accent hover:text-m-accent-light hover:bg-transparent p-0 m-0"
                            >
                                {showFullDescription ? 'Show Less' : 'Show More'}
                            </Button>
                        )}
                    </div>
                </div>

                <div className="flex flex-row gap-10 py-10">
                    <Card className="flex-1 dark:bg-m-white/10 dark:text-m-white">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Clock className="size-5" />
                                <span>Game Info</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Created</span>
                                <span className="font-medium">{TimeToString(game.createdAt)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Last Updated</span>
                                <span className="font-medium">{TimeToString(game.updatedAt)}</span>
                            </div>
                            {game.deployTime && (
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Last Deployed</span>
                                    <span className="font-medium">{TimeToString(game.deployTime)}</span>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="flex-1 dark:bg-m-white/10 dark:text-m-white">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Settings className="size-5" />
                                <span>Tags</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-2">
                                {game.tags?.map((tag) => (
                                    <Badge key={tag.tag} variant="secondary" className="bg-m-accent-light">
                                        {tag.tag}
                                    </Badge>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}