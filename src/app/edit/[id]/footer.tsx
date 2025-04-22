"use client";

import { Dice5, Rocket } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "~/app/components/ui/button";
import type { Game } from "~/server/db/schema";
import { cn } from "~/lib/utils";
import Footer from "~/app/components/footer";

export function EditFooter(props: { game: Game }) {
    const router = useRouter();
    const game = props.game;
    const [open, setOpen] = useState(false);

    return <footer onClick={() => setOpen(!open)} className="cursor-pointer transition-all duration-200 fixed border-t-2 bottom-0 w-full bg-m-accent-ultrashallow dark:bg-m-black dark:text-m-white flex flex-col text-sm">
        <div className="flex flex-row justify-between items-center h-20">
            <div className="gap-6 ml-8 mr-auto flex flex-row">
                <Button variant="ghost" onClick={e => {
                    e.preventDefault();
                    router.push("/game/" + game.id);
                }}>
                    <Dice5 /><span className="text-xl font-bold">{game.name}</span>
                </Button>
            </div>
            <div className="hidden md:flex gap-6 ml-auto mr-8">
                <Button onClick={e => {
                    e.preventDefault();
                    router.push("/deploy/" + game.id);
                }}>
                    Deploy <Rocket />
                </Button>
            </div>
        </div>
        <div className={cn("bg-m-accent-ultrashallow dark:bg-m-black transition-all duration-300 border-t-2 border-m-black/15 dark:border-m-white/35 h-96", open ? "h-96 opacity-100" : "h-0 opacity-0")}>
            <div className="flex flex-col gap-4 p-4"></div>
        </div>
    </footer>
}