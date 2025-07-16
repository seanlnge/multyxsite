"use client";

import { ChevronDown, ChevronUp, Dice5, Rocket } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "~/app/components/ui/button";
import type { Game } from "~/server/db/schema";
import { cn } from "~/lib/utils";

export function EditFooter(props: { game: Game }) {
    const router = useRouter();
    const game = props.game;
    const [open, setOpen] = useState(false);

    return <>
        <div className="h-12" />
        <footer className="transition-all duration-200 fixed border-t-2 bottom-0 w-full bg-m-accent-ultrashallow dark:bg-m-black dark:text-m-white flex flex-col text-sm">
            <div className="cursor-pointer flex flex-row justify-between items-center h-12" onClick={() => setOpen(!open)}>
                <div className="gap-6 ml-4 mr-auto flex flex-row">
                    <Button variant="ghost" onClick={e => {
                        e.preventDefault();
                        router.push("/game/" + game.id);
                    }}>
                        <Dice5 /><span className="text-xl font-bold">{game.name}</span>
                    </Button>
                </div>
                <div className="flex flex-row gap-4 ml-auto mr-4 items-center">
                    <Button onClick={e => {
                        e.preventDefault();
                        router.push("/deploy/" + game.id);
                    }}>
                        Deploy <Rocket />
                    </Button>
                    {open ? <ChevronUp className="size-6" /> : <ChevronDown className="size-6" />}
                </div>
            </div>
            <div className={cn("bg-m-accent-ultrashallow dark:bg-m-black transition-all duration-300 border-t-2 border-m-black/15 dark:border-m-white/35", open ? "h-[calc(75vh-80px)] opacity-100" : "h-0 opacity-0")}>
                <div className="flex flex-col gap-4 justify-between p-4 h-full">
                    <div className="flex flex-row gap-4">
                        <h1>hello</h1>
                    </div>
                </div>
            </div>
        </footer>
    </>;
}