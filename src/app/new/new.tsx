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
    const [spaceName, setSpaceName] = useState("");
    const [template, setTemplate] = useState("");
    const [githubClient, setGithubClient] = useState("");
    const [githubServer, setGithubServer] = useState("");
    const [description, setDescription] = useState("");

    const [loadingStatus, setLoadingStatus] = useState("");

    const { mutate: createSpace } = api.space.create.useMutation({
        onMutate: () => setLoadingStatus("Creating your space..."),

        onSuccess: (response) => {
            const id = response?.id;

            if(!id) return toast({
                title: "Uh oh!",
                description: response?.error ?? "Unknown error occured, please try again",
                variant: "destructive",
                
                action: <ToastAction altText="okay">Okay</ToastAction>
            });

            const workspaceConfig = {
                spaceId: id,
                template: template == 'github' ? undefined : template,
                githubRepo: template == 'github' ? {
                    clientRepo: githubClient,
                    serverRepo: githubServer
                } : undefined
            };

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
            if(!response?.workspace?.spaceId) return toast({
                title: "Uh oh!",
                description: "Unknown error occured, please try again",
                variant: "destructive",
                action: <ToastAction altText="okay">Okay</ToastAction>
            });

            setLoadingStatus("Complete! Sending you to the workspace...");
            router.push("/edit/" + response?.workspace?.spaceId);
        }
    })

    const create = () => {
        if(spaceName == "") return toast({
            title: "Uh oh!",
            description: "Your space must have a name",
            variant: "destructive",
            action: <ToastAction altText="okay">Okay</ToastAction>
        });

        if(spaceName.length > 255) return toast({
            title: "Uh oh!",
            description: "Your space name cannot be that long",
            variant: "destructive",
            action: <ToastAction altText="okay">Okay</ToastAction>
        });

        createSpace({ name: spaceName, description });
    }

    return (<main className="flex justify-center items-center h-[calc(100vh-72px)] bg-[url(/gradient_dream.png)]">
        <Card className="w-full max-w-xl p-6">
            <CardHeader>
                <h1 className="text-xl font-bold">New Space</h1>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
                <div>
                    <p>What should we call your space?</p>
                    <Input
                        type="text"
                        name="spacename"
                        placeholder="Space Name"
                        value={spaceName}
                        max={256}
                        onChange={e => setSpaceName(e.target.value)}
                    />
                </div>

                <div>
                    <p>What does your space do?</p>
                    <Input
                        type="text"
                        name="spacedesc"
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
                            <p>Link to the server code repository</p>
                            <Input
                                placeholder="https://github.com/seanlnge/multyx/examples/squares" 
                                onChange={(e) => setGithubServer(e.target.value)}
                            />
                        </div>

                        <div className="mt-4">
                            <p>Link to the client code repository</p>
                            <Input
                                placeholder="https://github.com/seanlnge/multyx/examples/squares" 
                                onChange={(e) => setGithubClient(e.target.value)}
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