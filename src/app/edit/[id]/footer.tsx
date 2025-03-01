"use client";

import { Dice5, Rocket } from "lucide-react";
import type { Session } from "next-auth";
import { useRouter } from "next/navigation";
import { Button } from "~/app/components/ui/button";
import type { Space } from "~/server/db/schema";

export function EditFooter(props: { space: Space }) {
    const router = useRouter();
    const space = props.space;

    return (
        <footer className="fixed border-t-2 border-slate-300 bottom-0 w-full p-4 bg-white flex justify-between items-center text-sm h-20">
            <div className="gap-6 ml-8 mr-auto flex flex-row">
                <Button variant="ghost" onClick={() => router.push("/space/" + space.id)}>
                    <Dice5 /><span className="text-xl font-bold">{space.name}</span>
                </Button>
            </div>
            <div className="hidden md:flex gap-6 ml-auto mr-8">
                <Button onClick={() => router.push("/deploy/" + space.id)}>
                    Deploy <Rocket />
                </Button>
            </div>
        </footer>
    );
}