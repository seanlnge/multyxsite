"use client";

import type { Creator } from "~/server/db/schema";
import { Button } from "../components/ui/button";
import { useState } from "react";
import { Textarea } from "../components/ui/textarea";
import { Input } from "../components/ui/input";
import { useToast } from "../components/hooks/use-toast";
import { api } from "~/trpc/react";
import { useRouter } from "next/navigation";

export default function Settings({ profile }: { profile: Creator }) {
    const [changed, setChanged] = useState(false);
    const [displayName, setDisplayName] = useState(profile.displayName);
    const [description, setDescription] = useState(profile.description ?? "");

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
        updateProfile({ description, displayName });
    }

    return <div className="h-full p-32 bg-m-white flex flex-col gap-6">
        <div className="pb-8 flex flex-row items-center">
            <h1 className="text-m-black text-4xl font-bold mr-auto">Profile Settings</h1>
            <Button className="ml-auto" onClick={saveProfile} disabled={!changed}>Save</Button>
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
    </div>;
}