"use client";

import { Dice5, Rocket } from "lucide-react";
import type { Session } from "next-auth";
import { useRouter } from "next/navigation";
import { Button } from "~/app/components/ui/button";
import type { Game } from "~/server/db/schema";

export function EditFooter(props: { game: Game, user: Session['user']}) {
    const router = useRouter();
    const game = props.game;
    const user = props.user;

    return (
        <footer className="fixed border-t-2 border-slate-300 bottom-0 w-full p-4 bg-white flex justify-between items-center text-sm h-20">
            <div className="gap-6 ml-8 mr-auto flex flex-row">
                <Button variant="ghost" onClick={() => router.push("/game/" + game.id)}>
                    <Dice5 /><span className="text-xl font-bold">{game.name}</span>
                </Button>
            </div>
            <div className="hidden md:flex gap-6 ml-auto mr-8">
                <Button onClick={() => router.push("/deploy/" + game.id)}>
                    Deploy <Rocket />
                </Button>
            </div>
        </footer>
    );
}