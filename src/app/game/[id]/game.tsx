"use client";

import type { Game } from "~/server/db/schema";
import Link from "next/link";
import { Button } from "~/app/components/ui/button";
import { api } from "~/trpc/react";
import { Settings, Share2, Users, Trophy, Clock, Cpu, MemoryStick } from "lucide-react";
import { TimeToString } from "~/lib/utils";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "~/app/components/ui/card";
import { Badge } from "~/app/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "~/app/components/ui/avatar";
import { Separator } from "~/app/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "~/app/components/ui/tooltip";

export function GamePage({ game, owner }: { game: Game, owner: boolean }) {
    const router = useRouter();
    const { data: deployment } = api.deploy.get.useQuery({
        gameId: game.id
    }, {
        enabled: !!game.deployment,
        refetchInterval: 3000
    });

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <div className="relative bg-[url(/gradient_purple.png)] bg-fixed bg-cover bg-center h-[60vh] w-full">
                <div className="absolute inset-0 bg-m-primary opacity-40" />
                <div className="relative h-full flex flex-col">
                    {owner && game.deployment && (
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
                    )}
                    
                    <div className="flex-1 flex flex-col gap-6 px-8 md:px-24 justify-center">
                        <div className="flex items-center gap-4">
                            <Avatar className="size-16 border-2 border-m-primary">
                                <AvatarImage src={`https://d1qgib74a8xma4.cloudfront.net/${game.createdById}`} />
                                <AvatarFallback>{game.creator?.displayName?.[0] ?? "A"}</AvatarFallback>
                            </Avatar>
                            <div>
                                <h1 className="text-5xl font-bold text-m-black">
                                    {game.name}
                                </h1>
                                <Link href={"/profile/" + (encodeURIComponent(game.creator?.displayName ?? "0"))} className="text-m-accent-ultralight font-medium hover:text-m-accent-light transition-colors">
                                    by {game.creator?.displayName ?? "anon"}
                                </Link>
                            </div>
                        </div>
                        <p className="text-m-black opacity-80 max-w-2xl line-clamp-4 leading-loose">{game.description}</p>
                        <div className="flex gap-4 items-center">
                            <Link href={"/play/" + game.id}>
                                <Button className="w-48 bg-m-accent-light hover:bg-m-accent-ultralight text-m-black px-8 py-6 text-lg">
                                    Play Now
                                </Button>
                            </Link>
                            <Button variant="outline" className="text-m-black text-lg px-8 py-6 border-white/50 hover:bg-m-white">
                                <Share2 className="mr-2" /> Share
                            </Button>
                        </div>
                    </div>

                    <div className="p-4 flex flex-wrap gap-4 items-center justify-end text-m-white text-sm">
                        {deployment && (
                            <div className="flex gap-4">
                                <div className="flex items-center gap-2">
                                    <Cpu className="size-4" />
                                    <span>{deployment.vCPU} vCPUs</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <MemoryStick className="size-4" />
                                    <span>{deployment.gbRAM} GB RAM</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="container mx-auto px-4 py-8">
                <Tabs defaultValue="overview" className="space-y-6">
                    <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="settings">Settings</TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <Card>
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

                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Settings className="size-5" />
                                        <span>Tags</span>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex flex-wrap gap-2">
                                        {game.tags?.map((tag) => (
                                            <Badge key={tag.tag} variant="secondary">
                                                {tag.tag}
                                            </Badge>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    <TabsContent value="settings">
                        <Card>
                            <CardHeader>
                                <CardTitle>Game Settings</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {owner ? (
                                    <div className="space-y-4">
                                        <Button onClick={() => router.push("/game/" + game.id + "/settings")}>
                                            Edit Game Settings
                                        </Button>
                                    </div>
                                ) : (
                                    <p className="text-muted-foreground">Only the game owner can access these settings.</p>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}