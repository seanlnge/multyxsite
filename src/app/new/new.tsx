"use client";

import { useState } from "react";
import { api } from "~/trpc/react";
import { useRouter } from "next/navigation";

import { Card, CardContent, CardHeader } from "~/app/components/ui/card";
import { Input } from "~/app/components/ui/input";
import { Button } from "~/app/components/ui/button";
import { useToast } from "@/components/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { ToastAction } from "~/app/components/ui/toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/app/components/ui/select";
import { Separator } from "~/app/components/ui/separator";


export default function() {
    const router = useRouter();
    const { toast } = useToast();
    const [gameName, setGameName] = useState("");
    const [template, setTemplate] = useState("basic");
    const [githubUsername, setGithubUsername] = useState("");
    const [githubRepo, setGithubRepo] = useState("");
    const [githubClientPath, setGithubClientPath] = useState("");
    const [githubServerPath, setGithubServerPath] = useState("");
    const [githubBranch, setGithubBranch] = useState("main");
    const [description, setDescription] = useState("");

    const [loadingStatus, setLoadingStatus] = useState("");

    const { mutate: createGame } = api.game.create.useMutation({
        onMutate: () => setLoadingStatus("Creating your game..."),

        onSuccess: (response) => {
            const id = response?.id;

            if(!id) return toast({
                title: "Uh oh!",
                description: response?.error ?? "Unknown error occured, please try again",
                variant: "destructive",
                action: <ToastAction altText="okay">Okay</ToastAction>
            });

            let workspaceConfig: {
                gameId: number;
                template?: string;
                githubRepo?: {
                    repo: string;
                    githubUsername: string;
                    clientPath: string;
                    serverPath: string;
                    githubBranch: string;
                };
            } = {
                gameId: id,
                template: template === 'github' ? undefined : template
            };

            if (template === 'github') {
                try {
                    if (!githubRepo || !githubUsername) {
                        throw new Error("Please provide GitHub username and repository name");
                    }

                    workspaceConfig.githubRepo = {
                        repo: githubRepo,
                        githubUsername: githubUsername,
                        clientPath: githubClientPath || "/",
                        serverPath: githubServerPath || "/",
                        githubBranch: githubBranch || "main"
                    };
                } catch (error) {
                    toast({
                        title: "Invalid GitHub Information",
                        description: error instanceof Error ? error.message : "Please check your GitHub information",
                        variant: "destructive",
                        action: <ToastAction altText="okay">Okay</ToastAction>
                    });
                    return;
                }
            }

            setLoadingStatus("Creating your workspace...");
            createWorkspace(workspaceConfig);
        },

        onError: (response) => {
            setLoadingStatus("");

            return toast({
                title: "Uh oh!",
                description: response?.message ?? "Unknown error occured, please try again",
                variant: "destructive",
                action: <ToastAction altText="okay">Okay</ToastAction>
            });
        }
    });

    const { mutate: createWorkspace } = api.workspace.create.useMutation({
        onSuccess: (response) => {
            if(!response?.workspace?.gameId) return toast({
                title: "Uh oh!",
                description: "Unknown error occured, please try again",
                variant: "destructive",
                action: <ToastAction altText="okay">Okay</ToastAction>
            });

            setLoadingStatus("Complete! Sending you to the workspace...");
            router.push("/edit/" + response?.workspace?.gameId);
        }
    })

    const create = () => {
        if(gameName == "") return toast({
            title: "Uh oh!",
            description: "Your game must have a name",
            variant: "destructive",
            duration: 5000
        });

        if(gameName.length > 256) return toast({
            title: "Uh oh!",
            description: "Your game name cannot be that long",
            variant: "destructive",
            duration: 5000
        });

        if(description.length > 4096) return toast({
            title: "Uh oh!",
            description: "Your game description cannot be that long",
            variant: "destructive",
            duration: 5000
        });

        createGame({ name: gameName, description });
    }

    return (<main className="flex justify-center items-center py-16 min-h-[calc(100vh-72px)] bg-[url(/gradient_dream.png)]">
        <Card className="w-full max-w-xl p-6">
            <CardHeader>
                <h1 className="text-xl font-bold">New Game</h1>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
                <div>
                    <p>What should we call your game?</p>
                    <Input
                        type="text"
                        name="gamename"
                        placeholder="Game Name"
                        value={gameName}
                        max={256}
                        onChange={e => setGameName(e.target.value)}
                    />
                </div>

                <div>
                    <p>What does your game do?</p>
                    <Input
                        type="text"
                        name="gamedesc"
                        placeholder="Description"
                        value={description}
                        max={4096}
                        onChange={e => setDescription(e.target.value)}
                    />
                </div>

                <div>
                    <p>What template would you like to use?</p>
                    <Select onValueChange={(value) => setTemplate(value)}>
                        <SelectTrigger defaultValue="basic">
                            <SelectValue placeholder="Basic" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="basic">Basic</SelectItem>
                            <SelectItem value="shooter">Shooter</SelectItem>
                            <Separator />
                            <SelectItem value="github">Import from GitHub?</SelectItem>
                        </SelectContent>
                    </Select>

                    {template == 'github' && <div className="mt-4">
                        <Separator />

                        <div className="mt-4">
                            <p>GitHub Username</p>
                            <Input
                                placeholder="username" 
                                value={githubUsername}
                                onChange={(e) => setGithubUsername(e.target.value)}
                            />
                        </div>

                        <div className="mt-4">
                            <p>Repository Name</p>
                            <Input
                                placeholder="repository-name" 
                                value={githubRepo}
                                onChange={(e) => setGithubRepo(e.target.value)}
                            />
                        </div>

                        <div className="mt-4">
                            <p>Server Code Folder Path (optional)</p>
                            <Input
                                placeholder="path/to/server/folder" 
                                value={githubServerPath}
                                onChange={(e) => setGithubServerPath(e.target.value)}
                            />
                        </div>

                        <div className="mt-4">
                            <p>Client Code Folder Path (optional)</p>
                            <Input
                                placeholder="path/to/client/folder" 
                                value={githubClientPath}
                                onChange={(e) => setGithubClientPath(e.target.value)}
                            />
                        </div>

                        <div className="mt-4">
                            <p>GitHub Branch (optional)</p>
                            <Input
                                placeholder="main"
                                value={githubBranch}
                                onChange={(e) => setGithubBranch(e.target.value)}
                            />
                        </div>

                    </div>}
                </div>
            </CardContent>
            
            <div className="flex flex-row justify-start items-center gap-4 mt-4">
                <Button onClick={create} disabled={loadingStatus != ""}>
                    { loadingStatus != "" && <Loader2 className="animate-spin" /> }
                    Create
                </Button>
                {loadingStatus && <p>{loadingStatus}</p>}
            </div>
        </Card>
    </main>);
}