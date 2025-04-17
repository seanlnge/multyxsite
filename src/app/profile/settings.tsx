"use client";

import type { Creator } from "~/server/db/schema";
import { Button } from "../components/ui/button";
import { useState } from "react";
import { Textarea } from "../components/ui/textarea";
import { Input } from "../components/ui/input";
import { useToast } from "../components/hooks/use-toast";
import { api } from "~/trpc/react";
import { useRouter } from "next/navigation";
import { GithubOriginal, LinkedinOriginal } from "devicons-react";
import { GlobeIcon, InstagramIcon } from "lucide-react";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
    AlertDialogAction
} from "../components/ui/alert-dialog";

export default function Settings({ profile }: { profile: Creator }) {
    const [changed, setChanged] = useState(false);
    const [displayName, setDisplayName] = useState(profile.displayName);
    const [description, setDescription] = useState(profile.description ?? "");
    const [website, setWebsite] = useState(profile.website ?? "");
    const [github, setGithub] = useState(profile.github ?? "");
    const [linkedin, setLinkedin] = useState(profile.linkedin ?? "");
    const [instagram, setInstagram] = useState(profile.instagram ?? "");

    const router = useRouter();

    const { toast } = useToast();
    const { mutate: updateProfile } = api.profile.updateProfile.useMutation({
        onSuccess: () => {
            toast({
                className: "bg-green-200",
                title: "Success!",
                description: "Your profile information was saved successfully"
            });
            router.refresh();
        },
        onError: (err) => toast({
            variant: "destructive",
            title: "Uh oh!",
            description: err.data?.code == "BAD_REQUEST" ? err.message : "There was an issue saving your profile information"
        }),
    });

    function saveProfile() {
        setChanged(false);

        const links = {} as Record<string, string>;
        if(website) links.website = website;
        if(github) links.github = github;
        if(linkedin) links.linkedin = linkedin;
        if(instagram) links.instagram = instagram;
        updateProfile({ description, displayName, ...links });
    }

    const { mutate: deleteProfile } = api.profile.delete.useMutation({
        onSuccess: () => {
            toast({
                className: "bg-green-200",
                title: "Success!",
                description: "Your account has been deleted"
            });
            router.push("/");
        },
        onError: (err) => toast({
            variant: "destructive",
            title: "Uh oh!",
            description: err.data?.code == "BAD_REQUEST" ? err.message : "There was an issue deleting your profile information"
        }),
    });

    return <div className="h-full p-32 bg-m-white dark:bg-m-primary-blueshift text-m-black dark:text-m-white flex flex-col gap-6">
        <div className="pb-8 flex flex-row items-center">
            <h1 className="text-4xl font-bold mr-auto">Profile Settings</h1>
            <Button className="ml-auto dark:bg-m-accent-light dark:text-m-black" onClick={saveProfile} disabled={!changed}>Save</Button>
        </div>
        <div>
            <h4>Display Name</h4>
            <Input value={displayName} type="text" onChange={e => {
                setDisplayName(e.target.value);
                setChanged(true);
            }} />
        </div>
        <div>
            <h4>Description</h4>
            <Textarea value={description} spellCheck={false} onChange={e => {
                setDescription(e.target.value);
                setChanged(true);
            }} className="w-full min-h-40"/>
        </div>
        <div className="flex flex-col gap-4">
            <h4>Links</h4>
            <div className="inline-flex gap-4 w-full items-center">
                <GlobeIcon className="!size-6" />
                <Input value={website} placeholder="https://example.com" onChange={e => {
                    setWebsite(e.target.value);
                    setChanged(true);
                }}/>
            </div>
            <div className="inline-flex gap-4 w-full items-center">
                <GithubOriginal className="!size-6" />
                <Input value={github} placeholder="https://github.com/username" onChange={e => {
                    setGithub(e.target.value);
                    setChanged(true);
                }}/>
            </div>
            <div className="inline-flex gap-4 w-full items-center">
                <LinkedinOriginal className="!size-6" />
                <Input value={linkedin} placeholder="https://linkedin.com/in/username" onChange={e => {
                    setLinkedin(e.target.value);
                    setChanged(true);
                }}/>
            </div>
            <div className="inline-flex gap-4 w-full items-center">
                <InstagramIcon className="!size-6" />
                <Input value={instagram} placeholder="https://instagram.com/username" onChange={e => {
                    setInstagram(e.target.value);
                    setChanged(true);
                }}/>
            </div>
        </div>
        <div className="mt-20 flex justify-end gap-4">
            <AlertDialog>
                <AlertDialogTrigger asChild>    
                    <Button variant="destructive">Delete Account</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action will permanently delete your account and any games or deployments you have created. This action is irreversible.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={() => deleteProfile()}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <Button className="ml-auto dark:text-m-black" variant="outline" onClick={() => router.push("/profile/")}>Cancel</Button>
            <Button onClick={saveProfile} className="dark:bg-m-accent-light dark:text-m-black" disabled={!changed}>Save</Button>
        </div>
    </div>;
}